'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Mic } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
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
  estimateSpeechSeconds,
  affiliateTokenCost,
  type FirstModelAspect,
  type FirstModelSplit,
  type FirstModelVoiceMode,
} from '@/config/affiliate';

export type AdsKind = 'affiliate';

const KIND_TITLE: Record<AdsKind, { vi: string; en: string }> = {
  affiliate: { vi: 'Affiliate Ads', en: 'Affiliate Ads' },
};

export default function AdsPage({ kind }: { kind: AdsKind }) {
  const en = useLocale() === 'en';
  const title = en ? KIND_TITLE[kind].en : KIND_TITLE[kind].vi;
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">{en ? 'Loading...' : 'Đang tải...'}</div>}>
          <AuthGate
            next={`/${kind}`}
            title={en ? `Sign in to create ${title}` : `Đăng nhập để tạo ${title}`}
            description={
              en
                ? 'Your photo is animated with Pika H3 Flex and tokens are deducted from your account. Sign in to start.'
                : 'Ảnh của bạn được tạo chuyển động bằng Pika H3 Flex và trừ token trên tài khoản. Đăng nhập để bắt đầu.'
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

const MODE_CARDS: Array<{ value: FirstModelVoiceMode; vi: string; en: string; descVi: string; descEn: string }> = [
  {
    value: 'vieneu',
    vi: 'Giọng VieNeu',
    en: 'VieNeu voice',
    descVi: 'VieNeu đọc kịch bản bằng giọng tiếng Việt. Khẩu hình khớp với giọng đó.',
    descEn: 'VieNeu reads the script in Vietnamese. Lip movements match that voice.',
  },
  {
    value: 'pika',
    vi: 'Pika, không VieNeu',
    en: 'Pika only',
    descVi: 'Pika tự tạo giọng và khẩu hình từ kịch bản. Không dùng VieNeu.',
    descEn: 'Pika generates the voice and lip movements from the script. VieNeu is not used.',
  },
];

function AdsContent({ title }: { title: string }) {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const searchParams = useSearchParams();

  const [mode, setMode] = useState<FirstModelVoiceMode>('vieneu');
  const [split, setSplit] = useState<FirstModelSplit>('voice');
  const [script, setScript] = useState(searchParams.get('prompt') ?? '');
  const [duration, setDuration] = useState(15);
  const [aspect, setAspect] = useState<FirstModelAspect>(FM_DEFAULT_ASPECT);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState('');

  // Pika không dùng VieNeu nên luôn chia theo dấu phẩy.
  const effectiveSplit: FirstModelSplit = mode === 'pika' ? 'comma' : split;

  useEffect(() => {
    if (!imageFile) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const onPickImage = (file: File | undefined) => {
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

  const cost = affiliateTokenCost(duration);
  const speechSec = useMemo(() => estimateSpeechSeconds(script), [script]);
  const chars = script.length;

  // Cảnh báo kịch bản. Theo giọng đọc chỉ kiểm tra độ dài tối đa; thời gian thật
  // biết sau khi VieNeu đọc xong. Các mode khác ước lượng cả quá dài và quá ngắn.
  const warnings: string[] = [];
  if (chars > FM_MAX_SCRIPT_CHARS) {
    warnings.push(v(`Kịch bản vượt ${FM_MAX_SCRIPT_CHARS} ký tự, phần sau sẽ bị cắt.`, `Script is over ${FM_MAX_SCRIPT_CHARS} characters; the rest will be cut.`));
  }
  if (script.trim() && effectiveSplit === 'comma') {
    if (speechSec > duration) {
      warnings.push(v(`Kịch bản ước lượng ${speechSec} giây nói, dài hơn ${duration} giây đã chọn. Hãy rút ngắn hoặc tăng thời lượng.`, `Script is about ${speechSec}s of speech, longer than the ${duration}s chosen. Shorten it or increase the duration.`));
    } else if (speechSec < duration * 0.5) {
      warnings.push(v(`Kịch bản ước lượng ${speechSec} giây nói, ngắn hơn nhiều so với ${duration} giây. Hãy thêm nội dung hoặc giảm thời lượng.`, `Script is about ${speechSec}s of speech, much shorter than ${duration}s. Add content or reduce the duration.`));
    }
  }

  const canPreview = false; // Chưa kết nối máy chủ: xem trước sẽ bật khi API được nối.

  const cardBase = 'surface p-5 space-y-3';
  const label = 'text-sm font-semibold';
  const hint = 'text-xs text-[#64748B]';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#34D399]">Studio</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm text-[#94A3B8]">
          {v(
            'Tải ảnh người mẫu và kịch bản. Người trong ảnh sẽ nói kịch bản, ảnh là khung đầu của video.',
            'Upload a model photo and a script. The person in the photo speaks the script, and the photo is the first frame of the video.'
          )}
        </p>
      </header>

      {/* Chọn mode */}
      <section className="grid gap-3 sm:grid-cols-2">
        {MODE_CARDS.map((m) => {
          const active = mode === m.value;
          return (
            <button
              key={m.value}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(m.value)}
              className={`${cardBase} text-left transition-colors ${active ? 'border-[#34D399] bg-[#162238]' : 'hover:border-[#34D399]'}`}
            >
              <span className="block text-sm font-semibold text-[#F8FAFC]">{en ? m.en : m.vi}</span>
              <span className="block text-xs leading-relaxed text-[#94A3B8]">{en ? m.descEn : m.descVi}</span>
            </button>
          );
        })}
      </section>

      {/* Ảnh */}
      <section className={cardBase}>
        <p className={label}>{v('Ảnh người mẫu', 'Model photo')}</p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="h-40 w-28 rounded-lg object-cover border border-[#26324D]" />
          ) : (
            <div className="flex h-40 w-28 items-center justify-center rounded-lg border border-dashed border-[#26324D] text-xs text-[#64748B]">
              {v('Chưa có ảnh', 'No photo')}
            </div>
          )}
          <div className="space-y-2">
            <label className="btn-primary btn-sm inline-flex cursor-pointer gap-2">
              {v('Chọn ảnh', 'Choose photo')}
              <input
                type="file"
                accept={FM_IMAGE_TYPES.join(',')}
                className="sr-only"
                onChange={(e) => {
                  onPickImage(e.target.files?.[0]);
                  // Xoá giá trị để chọn lại đúng file đó vẫn kích hoạt onChange.
                  e.target.value = '';
                }}
              />
            </label>
            <p className={hint}>{v('JPG, PNG hoặc WebP, tối đa 10 MB.', 'JPG, PNG or WebP, up to 10 MB.')}</p>
            {imageError && <p className="text-xs text-[#F87171]">{imageError}</p>}
            <p className={hint}>
              {v(
                'Chỉ dùng ảnh của chính bạn hoặc ảnh bạn có quyền sử dụng. Video tạo ra là người thật nói, không được dùng để mạo danh.',
                'Only use a photo of yourself or one you have the right to use. The video shows a real-looking person speaking, so do not use it to impersonate anyone.'
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Kịch bản */}
      <section className={cardBase}>
        <div className="flex items-center justify-between">
          <p className={label}>{v('Kịch bản', 'Script')}</p>
          <span className="text-xs text-[#64748B]">
            {chars}/{FM_MAX_SCRIPT_CHARS} · {v('ước lượng', 'est.')} {speechSec}s
          </span>
        </div>
        <textarea
          value={script}
          onChange={(e) => setScript(e.target.value)}
          maxLength={FM_MAX_SCRIPT_CHARS + 200}
          rows={6}
          placeholder={v('Viết lời người trong ảnh sẽ nói…', 'Write what the person in the photo will say…')}
          className="w-full resize-none rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3 text-sm leading-relaxed placeholder:text-[#475569] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/20"
        />
        {warnings.map((w) => (
          <p key={w} className="text-xs text-[#FBBF24]">
            {w}
          </p>
        ))}
      </section>

      {/* Thời lượng, tỉ lệ, cách chia */}
      <section className={cardBase}>
        <div className="flex items-center justify-between">
          <p className={label}>{v('Thời lượng', 'Duration')}</p>
          <span className="text-sm font-semibold text-[#34D399]">{duration}s</span>
        </div>
        <input
          type="range"
          min={FM_MIN_SEC}
          max={FM_MAX_SEC}
          step={FM_STEP_SEC}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-full accent-[#34D399]"
          aria-label={v('Thời lượng video', 'Video duration')}
        />
        <div className="flex justify-between text-[11px] text-[#64748B]">
          <span>{FM_MIN_SEC}s</span>
          <span>{FM_MAX_SEC}s</span>
        </div>

        <div className="space-y-2 pt-2">
          <p className={label}>{v('Tỉ lệ khung hình', 'Aspect ratio')}</p>
          <div className="inline-flex rounded-xl border border-[#26324D] bg-[#0A0F1A] p-1">
            {FM_ASPECTS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAspect(a)}
                aria-pressed={aspect === a}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${aspect === a ? 'bg-[#1A2540] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <p className={label}>{v('Cách chia đoạn', 'How to split segments')}</p>
          {mode === 'vieneu' ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSplit('voice')}
                aria-pressed={effectiveSplit === 'voice'}
                className={`rounded-full border px-3 py-1.5 text-xs ${effectiveSplit === 'voice' ? 'border-[#34D399] text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8]'}`}
              >
                {v('Theo giọng đọc (chính xác)', 'By voice timing (exact)')}
              </button>
              <button
                type="button"
                onClick={() => setSplit('comma')}
                aria-pressed={effectiveSplit === 'comma'}
                className={`rounded-full border px-3 py-1.5 text-xs ${effectiveSplit === 'comma' ? 'border-[#34D399] text-[#F8FAFC]' : 'border-[#26324D] text-[#94A3B8]'}`}
              >
                {v('Theo dấu phẩy (ước lượng)', 'By commas (estimate)')}
              </button>
            </div>
          ) : (
            <p className={hint}>{v('Mode Pika chia theo dấu phẩy (ước lượng).', 'Pika mode splits by commas (estimate).')}</p>
          )}
          {mode === 'vieneu' && (
            <p className={hint}>
              {v(`Giọng: ${FM_DEFAULT_VOICE} (mặc định). Chọn giọng khác sẽ có sau.`, `Voice: ${FM_DEFAULT_VOICE} (default). Other voices coming later.`)}
            </p>
          )}
        </div>
      </section>

      {/* Ước lượng và xem trước */}
      <section className="surface flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {v('Ước lượng', 'Estimate')}: <span className="text-[#34D399]">{cost} token</span>
          </p>
          <p className={hint}>
            {v(
              'Giá cuối cùng tính theo độ dài thật sau khi xử lý kịch bản. Lỗi sẽ được hoàn token.',
              'The final price is based on the actual length after the script is processed. Failed jobs are refunded.'
            )}
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <button type="button" disabled={!canPreview} className="btn-primary btn-sm gap-2 disabled:opacity-50">
            <Mic className="w-3.5 h-3.5" />
            {v('Xem trước', 'Preview')} · {v('sắp có', 'coming soon')}
          </button>
          <p className={hint}>
            {v('Máy chủ chưa được kết nối, nút này sẽ bật sau.', 'The server is not connected yet; this button will be enabled later.')}
          </p>
        </div>
      </section>
    </div>
  );
}
