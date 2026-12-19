'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Download, AlertTriangle, Star, RotateCcw, Volume2, Square } from 'lucide-react';
import { generateAudio, downloadGenerated, revokeGenerated, isAbortError, type GeneratedAudio } from '@/lib/vieneu/runtime';
import { listVoices, GENDER_LABEL, STYLE_LABEL, GENDER_LABEL_EN, STYLE_LABEL_EN, type VoiceInfo } from '@/lib/vieneu/voices';
import { MAX_TEXT_CHARS } from '@/lib/vieneu/constants';
import { useVieneuRuntime, useVoiceCatalog, useG2pInstalled, formatBytes } from './useVoiceRuntime';
import { translateApiMessage } from '@/lib/i18n/api-error-translator';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

const SAMPLE_TEXTS = [
  'Chào các bạn, hôm nay mình sẽ giới thiệu sản phẩm mới của cửa hàng.',
  'Trời mưa từ chiều, phố xá vắng hẳn. Anh ngồi bên cửa sổ và nghe tiếng mưa rơi.',
  'Bản tin tối nay: thời tiết miền Bắc tiếp tục có mưa rào và dông rải rác.',
];

const STAGE_LABEL: Record<string, string> = {
  voices: 'Đang tải danh sách giọng',
  g2p: 'Đang tải bộ đọc tiếng Việt (sea-g2p)',
  tokenizer: 'Đang tải tokenizer',
  heads: 'Đang tải trọng số đầu ra',
  config: 'Đang tải cấu hình model',
  backbone: 'Đang tải mô hình ngôn ngữ (lần đầu có thể lâu)',
  codec: 'Đang tải codec âm thanh',
  ready: 'Sẵn sàng',
};

const STAGE_LABEL_EN: Record<string, string> = {
  voices: 'Loading voice list',
  g2p: 'Loading Vietnamese reader (sea-g2p)',
  tokenizer: 'Loading tokenizer',
  heads: 'Loading output weights',
  config: 'Loading model config',
  backbone: 'Loading language model (the first time may take a while)',
  codec: 'Loading audio codec',
  ready: 'Ready',
};

type GenderFilter = 'all' | 'male' | 'female';

export default function VoiceStudio() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const localize = (message: string) => (pick(locale, { en: translateApiMessage(message), vi: message }));
  const runtime = useVieneuRuntime();
  const { catalog, error: catalogError } = useVoiceCatalog();
  const g2pInstalled = useG2pInstalled();

  const voices = useMemo(() => (catalog ? listVoices(catalog) : []), [catalog]);
  const [voiceId, setVoiceId] = useState<string>('');
  const [gender, setGender] = useState<GenderFilter>('all');
  const [text, setText] = useState(SAMPLE_TEXTS[0]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audio, setAudio] = useState<GeneratedAudio | null>(null);
  const audioRef = useRef<GeneratedAudio | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!voiceId && catalog) setVoiceId(catalog.default_voice);
  }, [catalog, voiceId]);

  useEffect(() => {
    audioRef.current = audio;
  }, [audio]);

  // Rời trang khi đang tạo: huỷ yêu cầu để worker không tiếp tục làm việc vô ích.
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      revokeGenerated(audioRef.current?.url);
    },
    [],
  );

  const shownVoices = voices.filter((v) => gender === 'all' || v.gender === gender);
  const selected = voices.find((v) => v.id === voiceId) ?? null;
  const trimmed = text.trim();
  const tooLong = text.length > MAX_TEXT_CHARS;
  const canRun = !busy && trimmed.length > 0 && !tooLong && !!voiceId && g2pInstalled !== false;

  const run = async () => {
    if (!canRun) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setError(null);
    setBusy(true);
    setProgress(null);
    try {
      const result = await generateAudio(
        trimmed,
        voiceId,
        {},
        (done, total) => setProgress({ done, total }),
        controller.signal,
      );
      if (controller.signal.aborted) {
        revokeGenerated(result.url);
        return;
      }
      revokeGenerated(audioRef.current?.url);
      setAudio(result);
    } catch (e) {
      // Dừng chủ động không phải lỗi: giữ bản âm thanh cũ và không hiện thông báo.
      if (!isAbortError(e)) setError(e instanceof Error ? localize(e.message) : v('Không tạo được giọng', 'Could not generate the voice'));
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
      setProgress(null);
    }
  };

  const stop = () => controllerRef.current?.abort();

  const download = () => {
    if (!audio || !selected) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    downloadGenerated(audio, `vieneu-${selected.id.replace(/\s+/g, '_')}-${stamp}`);
  };

  const stageText =
    runtime.status === 'loading'
      ? (pick(locale, { en: STAGE_LABEL_EN, vi: STAGE_LABEL }))[runtime.stage] ?? v('Đang tải', 'Loading')
      : null;
  const pct = runtime.total > 0 ? Math.min(100, Math.round((runtime.loaded / runtime.total) * 100)) : null;

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#0A1020] text-[#F8FAFC]">
      <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#26324D] bg-[#111A2D] px-3 py-1 text-xs text-[#94A3B8]">
              <Mic className="w-3.5 h-3.5 text-[#A3E635]" /> VieNeu-TTS v3 Turbo · {v('chạy trên trình duyệt', 'runs in your browser')}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">{v('Tạo giọng đọc tiếng Việt', 'Create Vietnamese voice-overs')}</h1>
            <p className="mt-2 text-sm text-[#94A3B8]">
              {v(
                'Văn bản không rời khỏi máy bạn: model và bộ đọc chạy trực tiếp trong trình duyệt. Lần đầu sẽ tải model về, các lần sau dùng bản đã lưu.',
                'Your text never leaves your device: the model and reader run directly in the browser. The first time, the model is downloaded; after that, the saved copy is used.'
              )}
            </p>
          </div>

          {g2pInstalled === false && (
            <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#FDE68A]">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4" /> {v('Chưa có bộ đọc tiếng Việt', 'Vietnamese reader not installed')}
              </div>
              <p className="mt-2 text-[#FDE68A]/90">
                {v('Chạy', 'Run')} <code className="rounded bg-black/30 px-1">vieneu-g2p-wasm/build_wasm.sh</code>{' '}
                {v('trên máy có Rust, rồi build lại web. Script đặt', 'on a machine with Rust, then rebuild the web app. The script puts')}{' '}
                <code className="rounded bg-black/30 px-1">sea_g2p.wasm</code> {v('và', 'and')}{' '}
                <code className="rounded bg-black/30 px-1">sea_g2p.bin</code> {v('vào', 'into')} <code>public/vieneu/</code>.
              </p>
            </div>
          )}

          {catalogError && (
            <div className="rounded-xl border border-[#F87171]/40 bg-[#F87171]/10 p-4 text-sm text-[#FCA5A5]">{localize(catalogError)}</div>
          )}

          <div className="space-y-2">
            <label htmlFor="voice-text" className="text-xs font-bold uppercase tracking-wider text-[#CBD5E1]">
              {v('Văn bản cần đọc', 'Text to read')}
            </label>
            <textarea
              id="voice-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={busy}
              rows={7}
              placeholder={v('Nhập văn bản tiếng Việt. Xuống dòng để ngắt đoạn.', 'Enter Vietnamese text. Use line breaks to split paragraphs.')}
              className="w-full resize-y rounded-xl bg-[#0A1020] border border-[#26324D] p-3 text-sm leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#A3E635] focus:ring-2 focus:ring-[#A3E635]/20"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_TEXTS.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={busy}
                    onClick={() => setText(s)}
                    className="rounded-full border border-[#26324D] px-2.5 py-1 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#A3E635] disabled:opacity-50"
                  >
                    {v('Mẫu', 'Sample')} {i + 1}
                  </button>
                ))}
              </div>
              <span className={tooLong ? 'text-[#F87171]' : 'text-[#64748B]'}>
                {text.length}/{MAX_TEXT_CHARS}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#26324D] bg-[#111A2D] p-4 space-y-3">
            <div className="text-sm">
              <span className="text-[#94A3B8]">{v('Giọng đã chọn:', 'Selected voice:')} </span>
              <span className="font-semibold">{selected ? selected.id : '—'}</span>
              {selected && (
                <span className="text-[#64748B]">
                  {' '}· {(pick(locale, { en: GENDER_LABEL_EN, vi: GENDER_LABEL }))[selected.gender]} · {selected.region} ·{' '}
                  {(pick(locale, { en: STYLE_LABEL_EN, vi: STYLE_LABEL }))[selected.style] ?? selected.style}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={busy ? stop : run}
              disabled={busy ? false : !canRun}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl font-bold py-3 disabled:opacity-40 disabled:cursor-not-allowed ${
                busy ? 'bg-[#F87171] text-[#0B1220]' : 'bg-[#A3E635] text-[#0B1220]'
              }`}
            >
              {busy ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
              {busy ? v('Dừng', 'Stop') : v('Tạo giọng', 'Generate voice')}
            </button>

            {busy && progress && progress.total > 0 && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-[#94A3B8]">
                  <span>{v('Đang tạo giọng', 'Generating voice')}</span>
                  <span>
                    {progress.done}/{progress.total} {v('đoạn', 'parts')}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#0A1020] overflow-hidden">
                  <div
                    className="h-full bg-[#38BDF8] transition-all"
                    style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {(runtime.status === 'loading' || runtime.status === 'error') && (
              <div className="space-y-1.5">
                {runtime.status === 'loading' && (
                  <>
                    <div className="flex justify-between text-[11px] text-[#94A3B8]">
                      <span>{stageText}</span>
                      <span>
                        {pct !== null ? `${pct}%` : ''} {runtime.total ? formatBytes(runtime.total) : ''}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#0A1020] overflow-hidden">
                      <div className="h-full bg-[#A3E635] transition-all" style={{ width: `${pct ?? 5}%` }} />
                    </div>
                  </>
                )}
                {runtime.status === 'error' && runtime.error && (
                  <p className="text-xs text-[#FCA5A5]">{v('Lỗi VieNeu:', 'VieNeu error:')} {localize(runtime.error)}</p>
                )}
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 p-3 text-xs text-[#FCA5A5]">{localize(error)}</div>
            )}
          </div>

          {audio && (
            <div className="rounded-xl border border-[#26324D] bg-[#111A2D] p-4 space-y-3">
              <audio controls src={audio.url} className="w-full" />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                <span>
                  {audio.seconds.toFixed(1)} {v('giây', 'seconds')} · {audio.chunks} {v('đoạn', 'parts')} · WAV 48 kHz
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={run}
                    disabled={!canRun}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#26324D] px-3 py-1.5 hover:text-[#F8FAFC] disabled:opacity-40"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> {v('Tạo lại', 'Regenerate')}
                  </button>
                  <button
                    type="button"
                    onClick={download}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] text-[#0B1220] font-bold px-3 py-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> {v('Tải WAV', 'Download WAV')}
                  </button>
                </div>
              </div>
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-[#64748B]">
            {v(
              'Giọng và model VieNeu-TTS thuộc về tác giả pnnbao-ump (Phạm Nguyễn Ngọc Bảo). Khi dùng, vui lòng ghi nguồn pnnbao-ump theo giấy phép của dự án.',
              'The VieNeu-TTS voices and model belong to the author pnnbao-ump (Phạm Nguyễn Ngọc Bảo). When you use them, please credit pnnbao-ump as required by the project license.'
            )}
          </p>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{v('Chọn giọng', 'Choose a voice')}</h2>
            <div role="tablist" aria-label={v('Lọc theo giới tính', 'Filter by gender')} className="flex gap-1 rounded-xl border border-[#26324D] p-1">
              {(['all', 'male', 'female'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={gender === g}
                  onClick={() => setGender(g)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${gender === g ? 'bg-[#A3E635] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                >
                  {g === 'all'
                    ? `${v('Tất cả', 'All')} (${voices.length})`
                    : (pick(locale, { en: GENDER_LABEL_EN, vi: GENDER_LABEL }))[g]}
                </button>
              ))}
            </div>
          </div>

          {!catalog && !catalogError && <p className="text-sm text-[#64748B]">{v('Đang tải danh sách giọng…', 'Loading voice list…')}</p>}

          <div className="grid gap-2 sm:grid-cols-2">
            {shownVoices.map((v) => (
              <VoiceCard key={v.id} voice={v} selected={v.id === voiceId} disabled={busy} onPick={() => setVoiceId(v.id)} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function VoiceCard({
  voice,
  selected,
  disabled,
  onPick,
}: {
  voice: VoiceInfo;
  selected: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  const locale = useLocale();
  return (
    <button
      type="button"
      onClick={onPick}
      disabled={disabled}
      aria-pressed={selected}
      className={`text-left rounded-xl border p-3 transition disabled:opacity-60 ${
        selected ? 'border-[#A3E635] bg-[#A3E635]/10' : 'border-[#26324D] bg-[#111A2D] hover:border-[#475569]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sm truncate">{voice.id}</span>
        {voice.featured !== null && (
          <Star className="w-3.5 h-3.5 shrink-0 text-[#FACC15]" aria-label={pick(locale, { en: 'Featured voice', vi: 'Giọng nổi bật' })} />
        )}
      </div>
      <div className="mt-1 text-[11px] text-[#94A3B8]">
        {(pick(locale, { en: GENDER_LABEL_EN, vi: GENDER_LABEL }))[voice.gender]} · {voice.region} ·{' '}
        {(pick(locale, { en: STYLE_LABEL_EN, vi: STYLE_LABEL }))[voice.style] ?? voice.style}
      </div>
    </button>
  );
}
