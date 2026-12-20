'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Download, Film, Languages, Loader2, Upload, X } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { translateTokenCost, TRANSLATE_MAX_SECONDS, TRANSLATE_TOKENS_PER_SECOND } from '@/config/pricing';
import { LANGUAGES, getLanguageByCode } from '@/lib/localsub/languages';
import { qwenChat, qwenTranscribe } from '@/lib/localsub/qwen/client';
import type { RawWhisperChunk } from '@/lib/localsub/hallucination-filter';
import { generateTitle, type TitleResult } from '@/lib/localsub/qwen/title';
import { qwenAsrLanguage } from '@/lib/localsub/qwen/pure';
import { extractAudioMono16k } from '@/lib/localsub/audio-extractor';
import { filterAndBuildCues } from '@/lib/localsub/hallucination-filter';
import { cueLineParts, exportToSRT, triggerFileDownload } from '@/lib/localsub/subtitle-format';
import {
  DEFAULT_SUBTITLE_STYLE,
  SUBTITLE_STYLE_STORAGE_KEY,
  buildAssFile,
  layoutCueLines,
  sanitizeSubtitleStyle,
  stretchCueTimings,
  type SubtitleStyle,
} from '@/lib/localsub/subtitle-style';
import { SubtitleStyleControls, SubtitlePreviewOverlay } from '@/components/translate/SubtitleStyleControls';
import { getTranslatorProvider } from '@/lib/localsub/translators/registry';
import { aiWorkerClient } from '@/lib/localsub/worker-client';
import { renderVideoWithFFmpeg } from '@/lib/localsub/ffmpeg-renderer';
import { buildVieNeuDubTrack } from '@/lib/localsub/vieneu-dub';
import { vieneuBrowserEngine } from '@/lib/simulate/vieneu-browser-engine';
import { DEFAULT_VIENEU_VOICE_ID, VIENEU_VOICES } from '@/lib/simulate/vieneu-voices';
import type { SubtitleCue } from '@/lib/localsub/types';
import { pick } from '@/lib/i18n/pick';

type Stage = 'idle' | 'debiting' | 'extracting' | 'transcribing' | 'translating' | 'done' | 'error' | 'cancelled';

const TRANSLATORS = [
  { id: 'transformers-nllb', label: 'Cục bộ · NLLB-200 (khuyến nghị, chạy trong trình duyệt, không cần key, tải ~600 MB lần đầu)', labelEn: 'Local · NLLB-200 (recommended, runs in browser, no key, ~600 MB first download)' },
  { id: 'chrome-builtin', label: 'Cục bộ · Chrome Translator của Google (nhanh, chỉ Chrome)', labelEn: 'Local · Google Chrome Translator (fast, Chrome only)' },
  { id: 'qwen-omni', label: 'Online · Qwen3.5-Omni (có ngữ cảnh, cần mạng)', labelEn: 'Online · Qwen3.5-Omni (with context, needs network)' },
  { id: 'transformers-opus', label: 'Offline · Opus-MT (trong trình duyệt)', labelEn: 'Offline · Opus-MT (in browser)' },
  { id: 'mymemory', label: 'Online · MyMemory (giới hạn lượt)', labelEn: 'Online · MyMemory (rate-limited)' },
] as const;


/** Đọc thời lượng video từ metadata, không giải mã toàn bộ. */
function readDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement('video');
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      const d = el.duration;
      URL.revokeObjectURL(url);
      if (Number.isFinite(d) && d > 0) resolve(d);
      else reject(new Error('Không đọc được thời lượng video.'));
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Trình duyệt không mở được tệp này.'));
    };
    el.src = url;
  });
}

function fmtSeconds(s: number): string {
  const total = Math.round(s);
  const m = Math.floor(total / 60);
  const sec = String(total % 60).padStart(2, '0');
  return `${m}:${sec}`;
}

/** Studio dịch video: trừ token theo thời lượng, nhận dạng và dịch trong trình duyệt, xuất SRT hoặc video có phụ đề. */
export default function TranslateStudio() {
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('vi');
  const [translatorId, setTranslatorId] = useState<(typeof TRANSLATORS)[number]['id']>('transformers-nllb');
  /** Tiêu đề và tên file tự động (Qwen3.5-Omni). Null khi chưa dịch xong. */
  const [autoTitle, setAutoTitle] = useState<TitleResult | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [render, setRender] = useState<{ stage: 'idle' | 'running' | 'done' | 'error'; url?: string; message?: string; progress: number }>({ stage: 'idle', progress: 0 });

  const abortRef = useRef<AbortController | null>(null);
  const jobIdRef = useRef<string | null>(null);

  // Xem trước file gốc ngay sau khi chọn (video hoặc âm thanh). Video không rời máy: chỉ tạo URL cục bộ.
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  // Phụ đề trên video và cách xuất
  const [subShow, setSubShow] = useState(true);
  const [subStyle, setSubStyleState] = useState<SubtitleStyle>(DEFAULT_SUBTITLE_STYLE);

  // Khôi phục cài đặt phụ đề đã lưu của người dùng trên trình duyệt này
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SUBTITLE_STYLE_STORAGE_KEY);
      if (raw) setSubStyleState(sanitizeSubtitleStyle(JSON.parse(raw)));
    } catch {
      // localStorage bị chặn hoặc JSON hỏng: giữ mặc định
    }
  }, []);

  function updateSubStyle(patch: Partial<SubtitleStyle>) {
    const next = { ...subStyle, ...patch };
    setSubStyleState(next);
    try {
      localStorage.setItem(SUBTITLE_STYLE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // không lưu được thì vẫn dùng trong phiên hiện tại
    }
  }

  function resetSubStyle() {
    setSubStyleState(DEFAULT_SUBTITLE_STYLE);
    try {
      localStorage.removeItem(SUBTITLE_STYLE_STORAGE_KEY);
    } catch {
      // bỏ qua
    }
  }
  const [videoTime, setVideoTime] = useState(0);
  // Lồng tiếng VieNeu
  const [audioMode, setAudioMode] = useState<'original' | 'mix' | 'dub-only'>('original');
  const [voiceId, setVoiceId] = useState<string>(DEFAULT_VIENEU_VOICE_ID);
  const [dub, setDub] = useState<{ status: 'idle' | 'running' | 'done' | 'error'; progress: number; message?: string; bytes?: Uint8Array; url?: string }>({ status: 'idle', progress: 0 });
  const currentCue = cues.find((c) => videoTime >= c.start && videoTime < c.end);
  const previewLines = currentCue ? layoutCueLines(cueLineParts(currentCue, subStyle.mode), subStyle) : [];
  useEffect(() => {
    setPreviewError(false);
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const durationError = useMemo(() => {
    if (duration === null) return null;
    if (duration > TRANSLATE_MAX_SECONDS) {
      return v(`Video dài ${fmtSeconds(duration)}, vượt giới hạn ${TRANSLATE_MAX_SECONDS / 60} phút. Hãy cắt nhỏ video.`, `Video is ${fmtSeconds(duration)}, over the ${TRANSLATE_MAX_SECONDS / 60}-minute limit. Please split it.`);
    }
    return null;
  }, [duration, en]); // eslint-disable-line react-hooks/exhaustive-deps

  const cost = duration !== null && !durationError ? translateTokenCost(duration) : null;
  const busy = ['debiting', 'extracting', 'transcribing', 'translating'].includes(stage);
  const sameLang = sourceLang.toLowerCase() === targetLang.toLowerCase();

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setError(null);
    setCues([]);
    setStage('idle');
    setRender({ stage: 'idle', progress: 0 });
    setFile(f);
    setDuration(null);
    try {
      setDuration(await readDuration(f));
    } catch (err) {
      setError(err instanceof Error ? err.message : v('Lỗi đọc video', 'Could not read the video'));
      setFile(null);
    }
  }

  async function settle(status: 'done' | 'failed', reason?: string) {
    const jobId = jobIdRef.current;
    jobIdRef.current = null;
    if (!jobId) return;
    try {
      const res = await fetch(`/api/translations/${jobId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(status === 'failed' ? { status, error: reason?.slice(0, 500) } : { status }),
      });
      const json = (await res.json()) as { balance?: number };
      if (typeof json.balance === 'number') setBalance(json.balance);
    } catch {
      // Lỗi mạng khi đóng tác vụ: máy chủ sẽ tự hoàn sau 3 giờ
    }
  }

  async function start() {
    setAutoTitle(null);
    if (!file || duration === null || cost === null || sameLang || busy) return;
    setError(null);
    setCues([]);
    setRender({ stage: 'idle', progress: 0 });
    setStage('debiting');
    setMessage(v('Đang trừ token...', 'Charging tokens...'));
    setProgress(0);

    try {
      const res = await fetch('/api/translations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationSeconds: duration, sourceLang, targetLang, fileName: file.name }),
      });
      const json = (await res.json()) as { jobId?: string; newBalance?: number; error?: { message?: string } };
      if (!res.ok || !json.jobId) {
        throw new Error(json.error?.message || v('Không tạo được tác vụ', 'Could not start the job'));
      }
      jobIdRef.current = json.jobId;
      if (typeof json.newBalance === 'number') setBalance(json.newBalance);
    } catch (err) {
      setStage('error');
      setError(err instanceof Error ? err.message : v('Lỗi', 'Error'));
      return;
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      setStage('extracting');
      setMessage(v('Đang tách âm thanh...', 'Extracting audio...'));
      const ext = await extractAudioMono16k(file, (pct, msg) => {
        setProgress(Math.round(pct * 0.1));
        setMessage(msg);
      });
      if (ctrl.signal.aborted) throw new Error('ABORTED');

      setStage('transcribing');
      // Nhận dạng bằng Qwen3-ASR (Space công khai): cắt theo khoảng lặng, mốc thời gian lấy từ ranh giới đoạn.
      let chunks: RawWhisperChunk[];
      try {
        ({ chunks } = await qwenTranscribe(ext.pcm, ext.duration, {
          language: qwenAsrLanguage(sourceLang),
          signal: ctrl.signal,
          onProgress: (pct) => {
            setProgress(10 + Math.round(pct * 0.5));
            setMessage(v('Đang nhận dạng giọng nói bằng Qwen3-ASR...', 'Recognizing speech with Qwen3-ASR...'));
          },
        }));
      } catch (qwenErr) {
        // Qwen lỗi (Space ngừng, 429 kéo dài...): chuyển sang Whisper base chạy trong trình duyệt.
        if (ctrl.signal.aborted || (qwenErr instanceof Error && qwenErr.message === 'ABORTED')) throw qwenErr;
        setMessage(v('Qwen3-ASR đang lỗi, chuyển sang Whisper base trong trình duyệt...', 'Qwen3-ASR failed, switching to Whisper base in browser...'));
        setProgress(10);
        const whisper = await aiWorkerClient.transcribe(
          {
            pcm: ext.pcm,
            duration: ext.duration,
            modelId: 'Xenova/whisper-base',
            whisperLanguage: getLanguageByCode(sourceLang).whisperLang,
            devicePreference: 'auto',
            accuracyMode: 'balanced',
          },
          {
            onModelProgress: (pct) => setMessage(v(`Đang tải Whisper base (${pct}%)...`, `Downloading Whisper base (${pct}%)...`)),
            onWindowProgress: (pct) => {
              setProgress(10 + Math.round(pct * 0.5));
              setMessage(v('Đang nhận dạng bằng Whisper base trong trình duyệt...', 'Recognizing with Whisper base in browser...'));
            },
          },
        );
        chunks = whisper.chunks;
      }
      if (ctrl.signal.aborted) throw new Error('ABORTED');

      const built = filterAndBuildCues(chunks, ext.duration, 'balanced');
      if (built.cues.length === 0) {
        throw new Error(v('Không nhận dạng được lời nói trong video. Token đã được hoàn.', 'No speech was recognized. Tokens have been refunded.'));
      }

      setStage('translating');
      setProgress(60);
      setMessage(v('Đang dịch phụ đề...', 'Translating subtitles...'));
      const provider = getTranslatorProvider(translatorId);
      const translated = await provider.translateBatch(
        built.cues.map((c) => c.text),
        {
          sourceLang,
          targetLang,
          signal: ctrl.signal,
          onModelProgress: (pct) => setMessage(v(`Tải model dịch (${Math.round(pct)}%)...`, `Loading translation model (${Math.round(pct)}%)...`)),
          onProgress: (completed, total) => {
            setProgress(60 + Math.round((completed / Math.max(1, total)) * 40));
            setMessage(v(`Đã dịch ${completed}/${total} câu`, `Translated ${completed}/${total} lines`));
          },
        }
      );
      if (ctrl.signal.aborted) throw new Error('ABORTED');

      const merged: SubtitleCue[] = built.cues.map((cue, i) => ({
        ...cue,
        translatedText: translated[i] ?? cue.text,
        draftTranslatedText: translated[i] ?? cue.text,
      }));
      setCues(merged);
      // Tiêu đề và tên file tự động. Lỗi thì dùng tên file gốc, không làm hỏng kết quả dịch.
      setMessage(v('Đang tạo tiêu đề tự động...', 'Generating title...'));
      const meta = await generateTitle({
        originalName: file.name,
        lines: translated,
        targetCode: targetLang,
        translate: (prompt) => qwenChat({ system: 'Bạn là biên tập viên. Chỉ trả về JSON đúng yêu cầu.', prompt, signal: ctrl.signal }),
      });
      setAutoTitle(meta);
      await settle('done');
      setStage('done');
      setProgress(100);
      setMessage(v(`Hoàn tất ${merged.length} câu phụ đề: ${meta.title}`, `Done: ${merged.length} subtitle lines: ${meta.title}`));
    } catch (err) {
      const aborted = ctrl.signal.aborted || (err instanceof Error && err.message === 'ABORTED');
      const msg = aborted ? v('Đã dừng. Token được hoàn lại.', 'Stopped. Tokens refunded.') : err instanceof Error ? err.message : v('Lỗi không xác định', 'Unknown error');
      await settle('failed', msg);
      setStage(aborted ? 'cancelled' : 'error');
      setError(aborted ? null : msg);
      setMessage(aborted ? msg : '');
    } finally {
      abortRef.current = null;
    }
  }

  function cancel() {
    abortRef.current?.abort();
    aiWorkerClient.abort();
  }

  function updateCue(id: string, text: string) {
    setCues((cur) => cur.map((c) => (c.id === id ? { ...c, translatedText: text, isEdited: true } : c)));
  }

  function downloadSrt() {
    const base = autoTitle?.fileName ?? (file?.name ?? 'subtitle').replace(/\.[a-z0-9]+$/i, '');
    triggerFileDownload(exportToSRT(stretchCueTimings(cues, subStyle.autoStretch), subStyle.mode), `${base}.${targetLang}.srt`, 'application/x-subrip');
  }

  async function makeDub() {
    if (cues.length === 0 || !duration || dub.status === 'running') return;
    if (dub.url) URL.revokeObjectURL(dub.url);
    setDub({ status: 'running', progress: 0, message: v('Đang chuẩn bị VieNeu...', 'Preparing VieNeu...') });
    const unsub = vieneuBrowserEngine.subscribe((p) => {
      if (p.status === 'downloading' || p.status === 'initializing') {
        setDub((cur) => (cur.status === 'running' ? { ...cur, message: p.message } : cur));
      }
    });
    try {
      const bytes = await buildVieNeuDubTrack(cues, voiceId, duration, {
        onProgress: (done, total) =>
          setDub((cur) => ({ ...cur, status: 'running', progress: Math.round((done / total) * 100), message: v('Đang đọc phụ đề', 'Reading subtitles') })),
      });
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'audio/wav' }));
      setDub({ status: 'done', progress: 100, bytes, url });
      if (audioMode === 'original') setAudioMode('mix');
    } catch (err) {
      setDub({ status: 'error', progress: 0, message: err instanceof Error ? err.message : v('Không tạo được giọng đọc', 'Could not generate voice-over') });
    } finally {
      unsub();
    }
  }

  async function renderMp4() {
    if (!file || cues.length === 0 || render.stage === 'running') return;
    setRender({ stage: 'running', progress: 2, message: v('Chuẩn bị FFmpeg...', 'Preparing FFmpeg...') });
    try {
      const res = await renderVideoWithFFmpeg({
        videoFile: file,
        assContent: buildAssFile(cues, subStyle),
        burnSubtitles: subShow,
        audioMode: dub.status === 'done' ? audioMode : 'original',
        dubbedWav: dub.status === 'done' ? dub.bytes ?? null : null,
        onStatus: (pct, msg) => setRender({ stage: 'running', progress: pct, message: msg }),
      });
      setRender({ stage: 'done', url: res.url, progress: 100 });
    } catch (err) {
      setRender({ stage: 'error', progress: 0, message: err instanceof Error ? err.message : v('Lỗi render', 'Render error') });
    }
  }

  function reset() {
    setFile(null);
    setDuration(null);
    setCues([]);
    setError(null);
    setStage('idle');
    setRender({ stage: 'idle', progress: 0 });
  }

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <header>
          <h1 className="flex items-center gap-2 text-[26px] sm:text-[30px] font-bold tracking-tight">
            <Languages className="w-7 h-7 text-[#34D399]" />
            {v('Dịch video', 'Video translation')}
          </h1>
          <p className="mt-2 text-[15px] text-[#94A3B8]">
            {v(
              `Nhận dạng giọng nói và dịch phụ đề ngay trong trình duyệt. Video không được tải lên máy chủ. Phí ${TRANSLATE_TOKENS_PER_SECOND} token mỗi giây video.`,
              `Speech recognition and subtitle translation run in your browser. The video never leaves your device. Cost: ${TRANSLATE_TOKENS_PER_SECOND} token per second of video.`
            )}
          </p>
          {balance !== null && (
            <p className="mt-1 text-sm text-[#64748B]">{v(`Số dư còn lại: ${balance} token`, `Balance: ${balance} tokens`)}</p>
          )}
        </header>

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <section className="rounded-2xl border border-[#26324D] bg-[#121B2E] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#34D399]/50 px-4 py-3 text-sm font-medium text-[#A7F3D0] hover:bg-[#34D399]/10 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
              <Upload className="w-4 h-4" />
              {file ? v('Chọn video khác', 'Choose another video') : v('Chọn video hoặc âm thanh', 'Choose a video or audio file')}
              <input type="file" accept="video/*,audio/*" onChange={onPick} className="sr-only" disabled={busy} />
            </label>
            {file && (
              <div className="flex items-center gap-2 text-sm text-[#CBD5E1] min-w-0">
                <Film className="w-4 h-4 shrink-0 text-[#94A3B8]" />
                <span className="truncate">{file.name}</span>
                {duration !== null && <span className="text-[#94A3B8]">· {fmtSeconds(duration)}</span>}
                {!busy && (
                  <button type="button" onClick={reset} aria-label={v('Bỏ video', 'Remove video')} className="ml-1 rounded p-1 text-[#94A3B8] hover:text-[#F8FAFC]">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {previewUrl && file && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#94A3B8]">{v('Xem trước', 'Preview')}</p>
              {file.type.startsWith('audio/') ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption
                <audio src={previewUrl} controls preload="metadata" onError={() => setPreviewError(true)} className="w-full" />
              ) : (
                // eslint-disable-next-line jsx-a11y/media-has-caption
                <div className="relative w-full">
                  <video
                    src={previewUrl}
                    controls
                    playsInline
                    preload="metadata"
                    onError={() => setPreviewError(true)}
                    onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
                    className="block w-full max-h-[360px] rounded-xl bg-black"
                  />
                  {subShow && previewLines.length > 0 && <SubtitlePreviewOverlay lines={previewLines} style={subStyle} />}
                </div>
              )}
              {previewError && (
                <p className="text-xs text-[#FCA5A5]">
                  {v(
                    'Trình duyệt không phát được file này. Bạn vẫn có thể dịch, nhưng nên thử file MP4 (H.264) để xem trước.',
                    'Your browser cannot play this file. You can still translate it, but an MP4 (H.264) file is recommended for preview.',
                  )}
                </p>
              )}
            </div>
          )}

          {cues.length > 0 && (
            <div className="space-y-3 rounded-xl border border-[#1E293B] bg-[#0B1220] p-4">
              <SubtitleStyleControls
                style={subStyle}
                showOnVideo={subShow}
                onShowChange={setSubShow}
                onChange={updateSubStyle}
                onReset={resetSubStyle}
                v={v}
              />

              <p className="pt-2 text-sm font-semibold text-[#E2E8F0]">{v('Giọng đọc phụ đề (VieNeu, trong trình duyệt)', 'Voice-over (VieNeu, in browser)')}</p>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label className="inline-flex items-center gap-2">
                  {v('Giọng', 'Voice')}
                  <select value={voiceId} onChange={(e) => setVoiceId(e.target.value)} disabled={dub.status === 'running'} className="rounded-lg border border-[#26324D] bg-[#0B1220] px-2 py-1">
                    {VIENEU_VOICES.map((vo) => (
                      <option key={vo.id} value={vo.id}>{vo.label} ({vo.region})</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={makeDub}
                  disabled={dub.status === 'running' || !duration}
                  className="rounded-lg border border-[#26324D] px-3 py-1.5 text-[#CBD5E1] hover:bg-white/[0.05] disabled:opacity-50"
                >
                  {dub.status === 'done' ? v('Tạo lại giọng đọc', 'Regenerate voice-over') : v('Tạo giọng đọc', 'Generate voice-over')}
                </button>
                {dub.status === 'running' && <span className="text-[#94A3B8]">{dub.message ?? ''} {dub.progress}%</span>}
                {dub.status === 'error' && <span className="text-[#FCA5A5]">{dub.message}</span>}
              </div>
              {dub.status === 'done' && dub.url && (
                <div className="space-y-2">
                  {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                  <audio src={dub.url} controls preload="metadata" className="w-full" />
                  <label className="inline-flex items-center gap-2 text-sm">
                    {v('Khi xuất video', 'When exporting')}
                    <select value={audioMode} onChange={(e) => setAudioMode(e.target.value as 'original' | 'mix' | 'dub-only')} className="rounded-lg border border-[#26324D] bg-[#0B1220] px-2 py-1">
                      <option value="original">{v('Giữ âm gốc', 'Keep original audio')}</option>
                      <option value="mix">{v('Trộn giọng đọc với âm gốc', 'Mix voice-over with original')}</option>
                      <option value="dub-only">{v('Chỉ giọng đọc', 'Voice-over only')}</option>
                    </select>
                  </label>
                </div>
              )}
              <p className="text-xs text-[#64748B]">
                {v('Đổi bản dịch sau khi tạo giọng đọc thì cần bấm tạo lại.', 'If you edit translations after generating, regenerate the voice-over.')}
              </p>
            </div>
          )}

          {durationError && <p className="text-sm text-[#FCA5A5]">{durationError}</p>}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-sm">
              <span className="mb-1 block text-[#94A3B8]">{v('Ngôn ngữ gốc', 'Source language')}</span>
              <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)} disabled={busy} className="w-full rounded-lg border border-[#26324D] bg-[#0B1220] px-3 py-2">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.nameVi} ({l.code})</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-[#94A3B8]">{v('Dịch sang', 'Translate to')}</span>
              <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} disabled={busy} className="w-full rounded-lg border border-[#26324D] bg-[#0B1220] px-3 py-2">
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.nameVi} ({l.code})</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-[#94A3B8]">{v('Bộ dịch', 'Translator')}</span>
              <select value={translatorId} onChange={(e) => setTranslatorId(e.target.value as (typeof TRANSLATORS)[number]['id'])} disabled={busy} className="w-full rounded-lg border border-[#26324D] bg-[#0B1220] px-3 py-2">
                {TRANSLATORS.map((t) => (
                  <option key={t.id} value={t.id}>{pick(locale, { en: t.labelEn, vi: t.label })}</option>
                ))}
              </select>
            </label>
            <div className="block text-sm">
              <span className="mb-1 block text-[#94A3B8]">{v('Nhận dạng giọng nói', 'Speech recognition')}</span>
              <p className="rounded-lg border border-[#26324D] bg-[#0B1220] px-3 py-2 text-xs text-[#64748B]">
                {v('Qwen3-ASR (Hugging Face Space). Cần mạng, không tải model về máy.', 'Qwen3-ASR (Hugging Face Space). Needs internet, no model download.')}
              </p>
            </div>
          </div>
          {sameLang && <p className="text-sm text-[#FCA5A5]">{v('Ngôn ngữ nguồn và đích phải khác nhau.', 'Source and target languages must differ.')}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={start}
              disabled={!file || duration === null || cost === null || sameLang || busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#34D399] px-5 py-2.5 text-sm font-semibold text-[#0A0F1A] disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {cost !== null ? v(`Dịch video · ${cost} token`, `Translate · ${cost} tokens`) : v('Dịch video', 'Translate')}
            </button>
            {busy && (
              <button type="button" onClick={cancel} className="rounded-xl border border-[#26324D] px-4 py-2.5 text-sm text-[#CBD5E1] hover:bg-white/[0.05]">
                {v('Dừng và hoàn token', 'Stop and refund')}
              </button>
            )}
          </div>

          {stage !== 'idle' && (
            <div className="space-y-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1220]">
                <div className="h-full bg-[#34D399] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="flex items-center gap-2 text-sm text-[#94A3B8]">
                {stage === 'done' && <Check className="w-4 h-4 text-[#34D399]" />}
                {message}
              </p>
            </div>
          )}
        </section>

        {cues.length > 0 && (
          <section className="rounded-2xl border border-[#26324D] bg-[#121B2E] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{v('Phụ đề', 'Subtitles')} <span className="text-sm font-normal text-[#94A3B8]">({cues.length})</span></h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={downloadSrt} className="inline-flex items-center gap-2 rounded-lg border border-[#26324D] px-3 py-2 text-sm text-[#CBD5E1] hover:bg-white/[0.05]">
                  <Download className="w-4 h-4" /> SRT
                </button>
                <button type="button" onClick={renderMp4} disabled={render.stage === 'running'} className="inline-flex items-center gap-2 rounded-lg bg-[#34D399]/15 px-3 py-2 text-sm font-medium text-[#A7F3D0] hover:bg-[#34D399]/25 disabled:opacity-50">
                  {render.stage === 'running' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                  {v('Xuất video có phụ đề', 'Export video with subtitles')}
                </button>
              </div>
            </div>

            <ol className="max-h-[480px] space-y-3 overflow-y-auto pr-1">
              {cues.map((c) => (
                <li key={c.id} className="rounded-lg border border-[#1E293B] bg-[#0B1220] p-3">
                  <div className="mb-1 flex justify-between text-xs text-[#64748B]">
                    <span>#{c.index}</span>
                    <span>{fmtSeconds(c.start)} → {fmtSeconds(c.end)}</span>
                  </div>
                  <p className="text-sm text-[#94A3B8]">{c.text}</p>
                  <textarea
                    value={c.translatedText ?? ''}
                    onChange={(e) => updateCue(c.id, e.target.value)}
                    rows={2}
                    aria-label={v(`Bản dịch câu ${c.index}`, `Translation of line ${c.index}`)}
                    className="mt-2 w-full resize-none rounded-md border border-[#26324D] bg-[#121B2E] px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#34D399]/40"
                  />
                </li>
              ))}
            </ol>

            {render.stage === 'running' && (
              <div className="space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1220]">
                  <div className="h-full bg-[#34D399] transition-all" style={{ width: `${render.progress}%` }} />
                </div>
                <p className="text-sm text-[#94A3B8]">{render.message}</p>
              </div>
            )}
            {render.stage === 'error' && <p className="text-sm text-[#FCA5A5]">{render.message}</p>}
            {render.stage === 'done' && render.url && (
              <div className="space-y-3">
                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                <video src={render.url} controls className="w-full rounded-xl bg-black" />
                <a href={render.url} download={`${(file?.name ?? 'video').replace(/\.[a-z0-9]+$/i, '')}.${targetLang}.mp4`} className="inline-flex items-center gap-2 text-sm text-[#34D399] hover:underline">
                  <Download className="w-4 h-4" /> {v('Tải video MP4', 'Download MP4')}
                </a>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
