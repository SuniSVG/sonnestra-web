'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Mic, Sparkles, Upload, X, Check, Clock, Film, CircleAlert, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { createSupabaseStorageClient } from '@/lib/supabase/browser';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import {
  FM_ASPECTS,
  FM_DEFAULT_ASPECT,
  FM_DEFAULT_VOICE,
  FM_IMAGE_TYPES,
  FM_MAX_IMAGE_MB,
  FM_MAX_SCRIPT_CHARS,
  FM_MAX_SEC,
  FM_MIN_SEC,
  FM_STEP_SEC,
  affiliateTokenCost,
  durationOptions,
  estimateSpeechSeconds,
  type FirstModelAspect,
  type FirstModelSplit,
  type FirstModelVoiceMode,
} from '@/config/affiliate';
import { pick } from '@/lib/i18n/pick';

export type AdsKind = 'affiliate';

const TITLE: Record<AdsKind, { vi: string; en: string }> = {
  affiliate: { vi: 'Affiliate Ads', en: 'Affiliate Ads' },
};

const SCRIPT_SUGGESTIONS = [
  {
    vi: 'Chào các bạn, hôm nay mình dùng thử kem dưỡng này. Thoa đều lên mặt mỗi tối, da mềm hơn hẳn.',
    en: 'Hi everyone, today I am trying this moisturiser. Apply it evenly every night and your skin feels softer.',
  },
  {
    vi: 'Mình là Lan, mình thích chiếc túi này vì nhẹ và đựng vừa laptop. Giá chỉ hơn hai trăm nghìn.',
    en: 'I am Lan, and I love this bag because it is light and fits a laptop. It costs just over two hundred thousand.',
  },
];

interface PreviewSegment { text: string; seconds: number }
/** Tác vụ Affiliate Ads (tối thiểu những trường giao diện cần). */
interface AffiliateJob {
  id: string;
  status: string;
  output_key?: string | null;
  error?: string | null;
}
const AFFILIATE_TERMINAL = ['done', 'failed', 'cancelled', 'refunded'];

interface PreviewResult {
  ok: boolean;
  precise: boolean;
  seconds: number;
  estimatedCost: number;
  segments: PreviewSegment[];
  warnings: string[];
}

export default function AdsPage({ kind }: { kind: AdsKind }) {
  const locale = useLocale();
  const en = locale !== 'vi';
  const title = pick(locale, { en: TITLE[kind].en, vi: TITLE[kind].vi });
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">{pick(locale, { en: 'Loading...', vi: 'Đang tải...' })}</div>}>
          <AuthGate
            next={`/${kind}`}
            title={pick(locale, { en: `Sign in to create ${title}`, vi: `Đăng nhập để tạo ${title}` })}
            description={
              pick(locale, { en: 'Your photo is animated with Pika H3 Flex and tokens are deducted from your account. Sign in to start.', vi: 'Ảnh của bạn được tạo chuyển động bằng Pika H3 Flex và trừ token trên tài khoản. Đăng nhập để bắt đầu.' })
            }
          >
            <AdsContent title={title} />
          </AuthGate>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

const MODE_CARDS: Array<{ value: FirstModelVoiceMode; icon: typeof Mic; vi: string; en: string; descVi: string; descEn: string }> = [
  {
    value: 'vieneu',
    icon: Mic,
    vi: 'Giọng VieNeu',
    en: 'VieNeu voice',
    descVi: 'VieNeu đọc kịch bản bằng giọng tiếng Việt. Khẩu hình khớp với giọng đó.',
    descEn: 'VieNeu reads the script in Vietnamese. Lip movements match that voice.',
  },
  {
    value: 'pika',
    icon: Sparkles,
    vi: 'Pika, không VieNeu',
    en: 'Pika only',
    descVi: 'Pika tự tạo giọng và khẩu hình từ kịch bản. Không dùng VieNeu.',
    descEn: 'Pika generates the voice and lip movements from the script. VieNeu is not used.',
  },
];

const ASPECT_SHAPE: Record<FirstModelAspect, string> = {
  '9:16': 'h-9 w-5',
  '16:9': 'h-5 w-9',
  '1:1': 'h-7 w-7',
};

function AdsContent({ title }: { title: string }) {
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const searchParams = useSearchParams();

  const [mode, setMode] = useState<FirstModelVoiceMode>('vieneu');
  const [split, setSplit] = useState<FirstModelSplit>('voice');
  const [script, setScript] = useState(searchParams.get('prompt') ?? '');
  const [duration, setDuration] = useState(15);
  const [aspect, setAspect] = useState<FirstModelAspect>(FM_DEFAULT_ASPECT);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [job, setJob] = useState<AffiliateJob | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const effectiveSplit: FirstModelSplit = mode === 'pika' ? 'comma' : split;
  const trimmed = script.trim();
  const canPreview = trimmed.length >= 10 && script.length <= FM_MAX_SCRIPT_CHARS && !previewing;
  // Tạo video hiện chỉ đi qua Pika H3 Flex (VPS chưa có VieNeu cho Affiliate).
  const canCreate = mode === 'pika' && trimmed.length >= 10 && script.length <= FM_MAX_SCRIPT_CHARS && imageFile !== null && !submitting;

  // Đổi bất kỳ lựa chọn nào thì kết quả xem trước cũ không còn đúng nữa.
  useEffect(() => {
    setPreview(null);
    setPreviewError('');
  }, [script, duration, mode, split, aspect]);

  useEffect(() => {
    if (!imageFile) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const acceptImage = (file: File | undefined) => {
    setImageError('');
    if (!file) return;
    if (!FM_IMAGE_TYPES.includes(file.type)) {
      setImageError(v('Chỉ nhận JPG, PNG hoặc WebP.', 'Only JPG, PNG or WebP are accepted.'));
      return;
    }
    if (file.size > FM_MAX_IMAGE_MB * 1024 * 1024) {
      setImageError(v(`Ảnh tối đa ${FM_MAX_IMAGE_MB} MB.`, `Image must be at most ${FM_MAX_IMAGE_MB} MB.`));
      return;
    }
    setImageFile(file);
  };

  // Tải ảnh người mẫu lên Storage bằng signed URL do server cấp (cùng cách với Minimal Ads).
  const uploadPhoto = async (file: File): Promise<string> => {
    const errText = v('Không tải được ảnh. Thử lại sau.', 'Could not upload the photo. Try again later.');
    let prep: Response;
    try {
      prep = await fetch('/api/uploads/reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: [{ mime: file.type, size: file.size }] }),
      });
    } catch {
      throw new Error(errText);
    }
    const prepData = await prep.json().catch(() => ({}));
    if (!prep.ok) throw new Error(prepData.error?.message || errText);
    const { path, token } = prepData.uploads[0];
    const supabase = createSupabaseStorageClient();
    const { error } = await supabase.storage.from('reference-images').uploadToSignedUrl(path, token, file, { contentType: file.type });
    if (error) throw new Error(`${file.name}: ${error.message}`);
    return path;
  };

  const pollJob = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || v('Không tải được tác vụ', 'Could not load the job'));
        setJob(data.job);
        if (AFFILIATE_TERMINAL.includes(data.job.status) && pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      } catch (err) {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = null;
        setCreateError(err instanceof Error ? err.message : v('Lỗi kết nối', 'Connection error'));
      }
    }, 3000);
  };

  const createVideo = async () => {
    if (!canCreate) return;
    setSubmitting(true);
    setCreateError('');
    setJob(null);
    try {
      const path = await uploadPhoto(imageFile as File);
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'affiliate_ads',
          prompt: trimmed,
          affiliate: { script: trimmed, durationSec: duration, aspect, image: path },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCreateError(data.error?.message || v('Không tạo được video.', 'Could not create the video.'));
        return;
      }
      setJob({ id: data.job.id, status: 'queued' });
      pollJob(data.job.id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : v('Không tạo được video.', 'Could not create the video.'));
    } finally {
      setSubmitting(false);
    }
  };

  const runPreview = async () => {
    if (!canPreview) return;
    setPreviewing(true);
    setPreviewError('');
    try {
      const res = await fetch('/api/affiliate/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: trimmed, durationSec: duration, mode, split: effectiveSplit, aspect }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setPreviewError(data?.error?.message ?? v('Không xem trước được. Thử lại sau.', 'Preview failed. Try again later.'));
        return;
      }
      setPreview(data as PreviewResult);
    } catch {
      setPreviewError(v('Mất kết nối mạng. Kiểm tra mạng rồi thử lại.', 'Network connection lost. Check your connection and try again.'));
    } finally {
      setPreviewing(false);
    }
  };

  const cost = affiliateTokenCost(duration);
  const speechSec = useMemo(() => estimateSpeechSeconds(script), [script]);
  const pct = Math.min(100, Math.round((script.length / FM_MAX_SCRIPT_CHARS) * 100));

  // Cảnh báo kịch bản: theo giọng đọc chỉ kiểm tra độ dài; các mode khác kiểm tra cả quá dài và quá ngắn.
  const warnings: string[] = [];
  if (script.length > FM_MAX_SCRIPT_CHARS) {
    warnings.push(v(`Kịch bản vượt ${FM_MAX_SCRIPT_CHARS} ký tự, phần sau sẽ bị cắt.`, `Script is over ${FM_MAX_SCRIPT_CHARS} characters; the rest will be cut.`));
  }
  if (trimmed && effectiveSplit === 'comma') {
    if (speechSec > duration) {
      warnings.push(v(`Ước lượng ${speechSec} giây nói, dài hơn ${duration} giây đã chọn.`, `About ${speechSec}s of speech, longer than the ${duration}s chosen.`));
    } else if (speechSec < duration * 0.5) {
      warnings.push(v(`Ước lượng ${speechSec} giây nói, ngắn hơn nhiều so với ${duration} giây.`, `About ${speechSec}s of speech, much shorter than ${duration}s.`));
    }
  }

  const sectionCls = 'rounded-2xl border border-[#26324D] bg-[#121B2E] p-5 sm:p-6 space-y-4';
  const headCls = 'text-sm font-semibold text-[#F8FAFC]';
  const hintCls = 'text-xs leading-relaxed text-[#64748B]';
  const chipBase = 'rounded-xl border px-3 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C]/60 active:scale-[0.97]';
  const chipOn = 'border-[#FF9F1C] bg-[#FF9F1C] text-[#0B1220] shadow-[0_0_0_1px_rgba(255,159,28,0.4)]';
  const chipOff = 'border-[#26324D] bg-[#0A0F1A] text-[#CBD5E1] hover:-translate-y-px hover:border-[#475569] hover:text-[#F8FAFC]';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#FF9F1C]">Studio</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm text-[#94A3B8]">
          {v(
            'Tải ảnh người mẫu và kịch bản. Người trong ảnh sẽ nói kịch bản, ảnh là khung đầu của video.',
            'Upload a model photo and a script. The person in the photo speaks the script, and the photo is the first frame of the video.',
          )}
        </p>
      </header>

      {/* 1. Chế độ giọng */}
      <section className={sectionCls}>
        <p className={headCls}>{v('1. Chọn giọng', '1. Choose voice')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODE_CARDS.map((m) => {
            const active = mode === m.value;
            const Icon = m.icon;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(m.value)}
                className={`group relative rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C]/60 active:scale-[0.99] ${
                  active
                    ? 'border-[#FF9F1C] bg-[#FF9F1C]/10 shadow-[0_8px_24px_-12px_rgba(255,159,28,0.5)]'
                    : 'border-[#26324D] bg-[#0A0F1A] hover:-translate-y-0.5 hover:border-[#475569] hover:bg-[#111A2C]'
                }`}
              >
                <span className="flex items-start gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${active ? 'bg-[#FF9F1C] text-[#0B1220]' : 'bg-[#1A2540] text-[#94A3B8] group-hover:text-[#F8FAFC]'}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-[#F8FAFC]">{pick(locale, { en: m.en, vi: m.vi })}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-[#94A3B8]">{pick(locale, { en: m.descEn, vi: m.descVi })}</span>
                  </span>
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${active ? 'border-[#FF9F1C] bg-[#FF9F1C] text-[#0B1220]' : 'border-[#475569]'}`}>
                    {active && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Ảnh */}
      <section className={sectionCls}>
        <p className={headCls}>{v('2. Ảnh người mẫu', '2. Model photo')}</p>
        {imageUrl ? (
          <div className="flex items-center gap-4 rounded-2xl border border-[#26324D] bg-[#0A0F1A] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="" className="h-28 w-20 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="truncate text-sm font-semibold text-[#F8FAFC]">{imageFile?.name}</p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#26324D] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#475569] hover:text-[#F8FAFC]">
                  <Upload className="h-3.5 w-3.5" />
                  {v('Đổi ảnh', 'Change')}
                  <input type="file" accept={FM_IMAGE_TYPES.join(',')} className="sr-only" onChange={(e) => { acceptImage(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                <button type="button" onClick={() => setImageFile(null)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#26324D] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#F87171] hover:text-[#F87171]">
                  <X className="h-3.5 w-3.5" />
                  {v('Bỏ ảnh', 'Remove')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <label
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); acceptImage(e.dataTransfer.files?.[0]); }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 ${
              dragging ? 'border-[#FF9F1C] bg-[#FF9F1C]/10' : 'border-[#334155] bg-[#0A0F1A] hover:border-[#FF9F1C]/60 hover:bg-[#111A2C]'
            }`}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1A2540] text-[#FF9F1C]">
              <Upload className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold text-[#F8FAFC]">{v('Kéo ảnh vào đây hoặc bấm để chọn', 'Drop a photo here or click to choose')}</span>
            <span className={hintCls}>{v('JPG, PNG hoặc WebP, tối đa 10 MB', 'JPG, PNG or WebP, up to 10 MB')}</span>
            <input type="file" accept={FM_IMAGE_TYPES.join(',')} className="sr-only" onChange={(e) => { acceptImage(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        )}
        {imageError && <p className="text-xs text-[#F87171]">{imageError}</p>}
        <p className={hintCls}>
          {v(
            'Chỉ dùng ảnh của chính bạn hoặc ảnh bạn có quyền sử dụng. Video tạo ra là người thật nói, không được dùng để mạo danh.',
            'Only use a photo of yourself or one you have the right to use. The video shows a real-looking person speaking, so do not use it to impersonate anyone.',
          )}
        </p>
      </section>

      {/* 3. Kịch bản */}
      <section className={sectionCls}>
        <div className="flex items-center justify-between gap-3">
          <p className={headCls}>{v('3. Kịch bản', '3. Script')}</p>
          <span className="text-xs tabular-nums text-[#64748B]">
            {script.length}/{FM_MAX_SCRIPT_CHARS} · {v('ước lượng', 'est.')} {speechSec}s
          </span>
        </div>
        <textarea
          value={script}
          onChange={(e) => setScript(e.target.value)}
          maxLength={FM_MAX_SCRIPT_CHARS + 200}
          rows={5}
          placeholder={v('Viết lời người trong ảnh sẽ nói…', 'Write what the person in the photo will say…')}
          className="w-full resize-none rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3 text-sm leading-relaxed placeholder:text-[#475569] transition-colors focus:border-[#FF9F1C] focus:outline-none focus:ring-2 focus:ring-[#FF9F1C]/20"
        />
        <div className="h-1 overflow-hidden rounded-full bg-[#1E293B]">
          <div className={`h-full rounded-full transition-all duration-300 ${pct > 100 ? 'bg-[#F87171]' : 'bg-[#FF9F1C]'}`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <div className="flex flex-wrap gap-2">
          {SCRIPT_SUGGESTIONS.map((item) => (
            <button
              key={item.vi}
              type="button"
              onClick={() => setScript(pick(locale, { en: item.en, vi: item.vi }))}
              className="cursor-pointer rounded-full border border-[#26324D] px-3 py-1.5 text-xs text-[#CBD5E1] transition-all duration-150 hover:-translate-y-px hover:border-[#FF9F1C] hover:text-[#F8FAFC] active:scale-[0.98]"
            >
              {(pick(locale, { en: item.en, vi: item.vi })).slice(0, 48)}…
            </button>
          ))}
        </div>
        {warnings.map((w) => (
          <p key={w} className="flex items-start gap-2 text-xs text-[#FBBF24]">
            <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" />
            <span>{w}</span>
          </p>
        ))}
      </section>

      {/* 4. Thời lượng */}
      <section className={sectionCls}>
        <div className="flex items-center justify-between">
          <p className={headCls}>{v('4. Thời lượng', '4. Duration')}</p>
          <span className="flex items-center gap-1.5 text-sm font-bold text-[#FF9F1C]">
            <Clock className="h-4 w-4" />
            {duration}s
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-[repeat(15,minmax(0,1fr))]">
          {durationOptions().map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={duration === s}
              onClick={() => setDuration(s)}
              className={`${chipBase} px-0 py-2 text-center text-xs ${duration === s ? chipOn : chipOff}`}
            >
              {s}s
            </button>
          ))}
        </div>
        <p className={hintCls}>{v(`Từ ${FM_MIN_SEC}s đến ${FM_MAX_SEC}s, mỗi bước ${FM_STEP_SEC}s.`, `From ${FM_MIN_SEC}s to ${FM_MAX_SEC}s, in ${FM_STEP_SEC}s steps.`)}</p>
      </section>

      {/* 5. Khung hình và cách chia */}
      <section className={sectionCls}>
        <p className={headCls}>{v('5. Khung hình và cách chia đoạn', '5. Frame and split')}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{v('Tỉ lệ', 'Aspect')}</p>
            <div className="flex flex-wrap gap-2">
              {FM_ASPECTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={aspect === a}
                  onClick={() => setAspect(a)}
                  className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C]/60 active:scale-[0.97] ${aspect === a ? chipOn : chipOff}`}
                >
                  <span className="flex h-10 w-10 items-center justify-center">
                    <span className={`${ASPECT_SHAPE[a]} rounded-sm border-2 ${aspect === a ? 'border-[#0B1220]' : 'border-current'}`} />
                  </span>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{v('Cách chia đoạn', 'Split')}</p>
            {mode === 'vieneu' ? (
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#26324D] bg-[#0A0F1A] p-1">
                {(
                  [
                    { value: 'voice', vi: 'Theo giọng đọc', en: 'By voice' },
                    { value: 'comma', vi: 'Theo dấu phẩy', en: 'By commas' },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={split === o.value}
                    onClick={() => setSplit(o.value)}
                    className={`cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${split === o.value ? 'bg-[#1A2540] text-[#F8FAFC] shadow-inner' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
                  >
                    {pick(locale, { en: o.en, vi: o.vi })}
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[#26324D] px-3 py-2.5 text-xs text-[#94A3B8]">
                {v('Mode Pika chia theo dấu phẩy.', 'Pika mode splits by commas.')}
              </p>
            )}
            <p className={hintCls}>
              {mode === 'vieneu'
                ? split === 'voice'
                  ? v(`Giọng: ${FM_DEFAULT_VOICE}. Thời lượng chính xác tính khi tạo video.`, `Voice: ${FM_DEFAULT_VOICE}. Exact timing is computed when the video is created.`)
                  : v('Ước lượng theo số từ, mỗi đoạn 5 giây.', 'Estimated from word count, 5 seconds per segment.')
                : v('Ước lượng theo số từ, mỗi đoạn 5 giây.', 'Estimated from word count, 5 seconds per segment.')}
            </p>
          </div>
        </div>
      </section>

      {/* Hành động */}
      <section className="sticky bottom-4 rounded-2xl border border-[#26324D] bg-[#0F1729]/95 p-4 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.6)] backdrop-blur sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Nút đặt bên trái: banner cookie ở góc dưới phải có thể che nút này. */}
          <div className="order-1 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={runPreview}
              disabled={!canPreview}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#FF9F1C] px-5 py-2.5 text-sm font-bold text-[#0B1220] shadow-[0_8px_20px_-8px_rgba(255,159,28,0.6)] transition-all duration-150 hover:-translate-y-px hover:bg-[#FFB347] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0"
            >
              {previewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
              {previewing ? v('Đang xem trước…', 'Previewing…') : v('Xem trước', 'Preview')}
            </button>
            <button
              type="button"
              onClick={createVideo}
              disabled={!canCreate}
              title={mode !== 'pika' ? v('Chọn chế độ Pika để tạo video', 'Choose Pika mode to create the video') : !imageFile ? v('Thêm ảnh người mẫu trước', 'Add a model photo first') : undefined}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#FF9F1C] px-5 py-2.5 text-sm font-bold text-[#FF9F1C] transition-all duration-150 hover:bg-[#FF9F1C]/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:border-[#26324D] disabled:text-[#64748B] disabled:hover:bg-transparent"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? v('Đang gửi…', 'Sending…') : v('Tạo video', 'Create video')}
            </button>
          </div>
          <div className="order-2 space-y-0.5">
            <p className="text-sm font-semibold text-[#F8FAFC]">
              {v('Ước lượng', 'Estimate')}: <span className="text-[#FF9F1C]">{cost} token</span>
            </p>
            <p className="text-xs text-[#64748B]">
              {v('Xem trước không trừ token. Lỗi khi tạo video sẽ được hoàn lại.', 'Preview costs no tokens. Failed videos are refunded.')}
            </p>
            {mode !== 'pika' && (
              <p className="text-xs text-[#FBBF24]">{v('Tạo video hiện dùng giọng Pika H3 Flex. Chọn chế độ Pika để tạo.', 'Video creation currently uses the Pika H3 Flex voice. Choose Pika mode to create.')}</p>
            )}
          </div>
        </div>
      </section>

      {/* Tạo video: trạng thái và kết quả */}
      {(createError || job) && (
        <section className="space-y-3 rounded-2xl border border-[#26324D] bg-[#0F1729] p-4 sm:p-5">
          {createError && (
            <p className="flex items-start gap-2 text-sm text-[#F87171]">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{createError}</span>
            </p>
          )}
          {job && job.status !== 'done' && !AFFILIATE_TERMINAL.includes(job.status) && (
            <p className="flex items-center gap-2 text-sm text-[#CBD5E1]">
              <Loader2 className="h-4 w-4 animate-spin" />
              {v('Đang tạo video. Trang này tự cập nhật, bạn có thể rời đi và quay lại sau.', 'Creating the video. This page updates on its own; you can leave and come back later.')}
            </p>
          )}
          {job && job.status === 'done' && job.output_key && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-[#F8FAFC]">{v('Video của bạn', 'Your video')}</h3>
              <video src={`/api/videos/${job.id}`} controls playsInline className="w-full max-w-sm rounded-xl bg-black" />
              <a href={`/api/videos/${job.id}`} download={`sonnestra_affiliate_${job.id}.mp4`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#34D399] hover:text-[#6EE7B7]">
                {v('Tải video (MP4)', 'Download video (MP4)')}
              </a>
            </div>
          )}
          {job && AFFILIATE_TERMINAL.includes(job.status) && job.status !== 'done' && (
            <p className="text-sm text-[#F87171]">
              {job.error || v('Không tạo được video. Token đã được hoàn lại.', 'The video could not be created. Tokens have been refunded.')}
            </p>
          )}
        </section>
      )}

      {/* Kết quả xem trước */}
      {previewError && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-[#7F1D1D] bg-[#2A1215] p-4 text-sm text-[#FCA5A5]">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{previewError}</span>
        </div>
      )}

      {preview && (
        <section className={sectionCls}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={headCls}>{v('Kết quả xem trước', 'Preview')}</p>
            {preview.ok && (
              <p className="text-xs tabular-nums text-[#94A3B8]">
                {preview.segments.length} {v('đoạn', 'segments')} · {preview.seconds}s · {preview.estimatedCost} token
              </p>
            )}
          </div>
          {!preview.ok ? (
            <p className="text-sm text-[#FCA5A5]">{v('Kịch bản chưa vừa thời lượng này. Xem cảnh báo bên trên.', 'The script does not fit this duration. See the warnings above.')}</p>
          ) : (
            <ol className="space-y-2">
              {preview.segments.map((s, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1A2540] text-xs font-bold text-[#FF9F1C]">{i + 1}</span>
                  <p className="flex-1 text-sm leading-relaxed text-[#E2E8F0]">{s.text}</p>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[#94A3B8]">{s.seconds}s</span>
                </li>
              ))}
            </ol>
          )}
          {preview.warnings.map((w) => (
            <p key={w} className="flex items-start gap-2 text-xs text-[#FBBF24]">
              <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>{w}</span>
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
