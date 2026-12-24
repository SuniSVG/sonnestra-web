'use client';
import { useLocalizePath } from '@/components/i18n/LocalizedLink';

import React, { useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useRouter } from 'next/navigation';
import { Video, Image as ImageIcon, Music, Megaphone, ArrowRight, Sparkles } from 'lucide-react';
import type { VideoJob } from '@/lib/types';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

type Kind = 'video' | 'image' | 'music' | 'affiliate';

const MIN_PROMPT = 10;
const MAX_PROMPT = 1000;

const MUSIC_SUGGESTIONS: Array<{ vi: string; en: string }> = [
  {
    vi: 'Synth-pop êm, nhịp 120, không khí đêm lái xe trên phố neon, giọng nữ ấm',
    en: 'Soft synth-pop, 120 BPM, a night drive through neon streets, warm female vocal',
  },
  {
    vi: 'Piano tối giản và tiếng mưa, không lời, cảm xúc yên bình buổi sáng',
    en: 'Minimal piano and rain, instrumental, calm morning mood',
  },
];

const AFFILIATE_SUGGESTIONS: Array<{ vi: string; en: string }> = [
  {
    vi: 'Chào các bạn, hôm nay mình dùng thử kem dưỡng này. Thoa đều lên mặt mỗi tối, da mềm hơn hẳn.',
    en: 'Hi everyone, today I am trying this moisturiser. Apply it evenly every night and your skin feels softer.',
  },
  {
    vi: 'Mình là Lan, mình thích chiếc túi này vì nhẹ và đựng vừa laptop. Giá chỉ hơn hai trăm nghìn.',
    en: 'I am Lan, and I love this bag because it is light and fits a laptop. It costs just over two hundred thousand.',
  },
];

const SUGGESTIONS: Array<{ vi: string; en: string }> = [
  {
    vi: 'Chân dung nữ châu Á, ánh sáng studio mềm, nền xám trung tính, phong cách tạp chí',
    en: 'Portrait of an Asian woman, soft studio light, neutral grey backdrop, magazine style',
  },
  {
    vi: 'Bộ đồ denim oversize trên phố Hà Nội buổi chiều, ánh vàng, phim nhựa',
    en: 'Oversized denim outfit on a Hanoi street in the afternoon, golden light, film look',
  },
  {
    vi: 'Sản phẩm serum trên bệ đá đen, giọt nước, ánh sáng từ bên trái, tối giản',
    en: 'Serum bottle on a black stone pedestal, water droplets, light from the left, minimalist',
  },
];

const STATUS_LABEL_EN: Record<string, string> = {
  queued: 'Queued',
  running: 'Processing',
  done: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  refunded: 'Failed, refunded',
};

const STATUS_LABEL: Record<string, string> = {
  queued: 'Đang chờ',
  running: 'Đang xử lý',
  done: 'Hoàn thành',
  failed: 'Lỗi',
  cancelled: 'Đã hủy',
  refunded: 'Lỗi, đã hoàn',
};

/**
 * Màn hình làm việc sau đăng nhập: chọn loại nội dung, nhập ý tưởng, rồi chuyển sang
 * trang tạo tương ứng với prompt đã điền sẵn. Logic tạo nội dung vẫn ở các trang đó.
 */
export default function StudioHome() {
  const router = useRouter();
  const lp = useLocalizePath();
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const [kind, setKind] = useState<Kind>('video');
  const [prompt, setPrompt] = useState('');
  const [jobs, setJobs] = useState<VideoJob[]>([]);

  useEffect(() => {
    fetch('/api/jobs')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.jobs)) setJobs((d.jobs as VideoJob[]).slice(0, 6));
      })
      .catch(() => {
        /* lịch sử chỉ là phần phụ */
      });
  }, []);

  const trimmed = prompt.trim();
  const ok = trimmed.length >= MIN_PROMPT && trimmed.length <= MAX_PROMPT;

  const go = () => {
    if (!ok) return;
    const target =
      kind === 'image' ? '/image' : kind === 'music' ? '/music' : kind === 'affiliate' ? '/affiliate' : '/create';
    router.push(lp(`${target}?prompt=${encodeURIComponent(trimmed)}`));
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#34D399]">Studio</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{v('Bạn muốn tạo gì hôm nay?', 'What would you like to create today?')}</h1>
        <p className="text-sm text-[#94A3B8]">{v('Chọn loại nội dung, mô tả ý tưởng, rồi tiếp tục ở bước tùy chỉnh.', 'Choose a content type, describe your idea, then continue to the customisation step.')}</p>
      </header>

      <section className="surface p-5 space-y-4">
        <div role="tablist" className="inline-flex rounded-xl border border-[#26324D] bg-[#0A0F1A] p-1">
          {(
            [
              { value: 'video', label: 'Video', icon: Video },
              { value: 'image', label: pick(locale, { en: 'Image', vi: 'Ảnh' }), icon: ImageIcon },
              { value: 'music', label: pick(locale, { en: 'Music', vi: 'Nhạc' }), icon: Music },
              { value: 'affiliate', label: 'Affiliate Ads', icon: Megaphone },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = kind === t.value;
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setKind(t.value)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  active ? 'bg-[#1A2540] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          maxLength={MAX_PROMPT}
          rows={4}
          placeholder={
            kind === 'video'
              ? v('Mô tả cảnh bạn muốn quay: chủ thể, chuyển động, ánh sáng, không khí…', 'Describe the scene you want: subject, motion, lighting, mood…')
              : kind === 'affiliate'
                ? v('Viết kịch bản quảng cáo affiliate: sản phẩm, lợi ích chính, ưu đãi, lời kêu gọi mua…', 'Write an affiliate ad script: product, main benefits, offer, call to buy…')
              : kind === 'music'
                ? v('Mô tả bài hát: thể loại, nhịp, cảm xúc, nhạc cụ, giọng hát…', 'Describe the song: genre, tempo, mood, instruments, vocals…')
                : v('Mô tả ảnh bạn muốn tạo: chủ thể, ánh sáng, nền, phong cách…', 'Describe the image you want: subject, lighting, background, style…')
          }
          className="w-full resize-none rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3 text-sm leading-relaxed placeholder:text-[#475569] focus:border-[#34D399] focus:outline-none focus:ring-2 focus:ring-[#34D399]/20"
        />

        <div className="flex flex-wrap gap-2">
          {(kind === 'music' ? MUSIC_SUGGESTIONS : kind === 'affiliate' ? AFFILIATE_SUGGESTIONS : SUGGESTIONS).map((item) => {
            const s = pick(locale, { en: item.en, vi: item.vi });
            return (
              <button
                key={item.vi}
                type="button"
                onClick={() => setPrompt(s)}
                className="rounded-full border border-[#26324D] px-3 py-1.5 text-xs text-[#CBD5E1] hover:border-[#34D399] hover:bg-[#162238]"
              >
                {s.length > 52 ? `${s.slice(0, 52)}…` : s}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#1E293B] pt-4">
          <span className="text-xs text-[#64748B]">
            {trimmed.length < MIN_PROMPT
              ? v(`Tối thiểu ${MIN_PROMPT} ký tự`, `At least ${MIN_PROMPT} characters`)
              : `${prompt.length}/${MAX_PROMPT}`}
          </span>
          <button type="button" onClick={go} disabled={!ok} className="btn-primary btn-sm gap-2 disabled:opacity-50">
            <Sparkles className="w-3.5 h-3.5" />
            {kind === 'video'
              ? v('Tiếp tục tạo video', 'Continue to create video')
              : kind === 'music'
                ? v('Tiếp tục tạo nhạc', 'Continue to create music')
                : kind === 'affiliate'
                    ? v('Tiếp tục tạo Affiliate Ads', 'Continue to Affiliate Ads')
                    : v('Tiếp tục tạo ảnh', 'Continue to create image')}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">{v('Gần đây', 'Recent')}</h2>
          <Link href="/dashboard" className="text-xs text-[#34D399] hover:underline">
            {v('Xem tất cả', 'View all')}
          </Link>
        </div>
        {jobs.length === 0 ? (
          <p className="surface-inset is-dashed p-6 text-center text-sm text-[#64748B]">
            {v('Chưa có tác vụ nào. Nội dung bạn tạo sẽ hiện ở đây.', 'No jobs yet. What you create will appear here.')}
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {jobs.map((j) => (
              <li key={j.id}>
                <Link
                  href={`/jobs/${j.id}`}
                  className="surface card-interactive flex items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="truncate text-sm text-[#CBD5E1]">{j.prompt}</span>
                  <span className="shrink-0 text-[11px] text-[#94A3B8]">{(pick(locale, { en: STATUS_LABEL_EN, vi: STATUS_LABEL }))[j.status] ?? j.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
