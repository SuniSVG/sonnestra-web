'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Film, Share2, ShieldAlert } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { detectSourcePlatform, SOURCE_MAX_ACTIVE_PER_USER, SOURCE_MAX_PER_DAY, type SourceQuality, type SourcePlatform } from '@/lib/sources/policy';
import { SOURCE_MAX_SECONDS } from '@/lib/sources/policy';
import { pick } from '@/lib/i18n/pick';

type Tab = 'long' | 'short';

const PLATFORM_NAME: Record<SourcePlatform, string> = { youtube: 'YouTube', bilibili: 'Bilibili', tiktok: 'TikTok', douyin: 'Douyin' };

/** Tab lớn "Nguồn" với hai tab nhỏ: video dài (YouTube, Bilibili) và video ngắn (TikTok, Douyin). Cùng một engine yt-dlp. */
export default function SourcesPanel() {
  const locale = useLocale();
  const [tab, setTab] = useState<Tab>('long');
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const tabs: Array<{ key: Tab; label: string; platforms: SourcePlatform[]; hint: string }> = [
    {
      key: 'long',
      label: v('YouTube · Bilibili', 'YouTube · Bilibili'),
      platforms: ['youtube', 'bilibili'],
      hint: v('Video dài và video nền tảng chia sẻ. Dán liên kết trang video.', 'Long-form and sharing-platform videos. Paste the video page link.'),
    },
    {
      key: 'short',
      label: v('TikTok · Douyin', 'TikTok · Douyin'),
      platforms: ['tiktok', 'douyin'],
      hint: v('Video ngắn dọc. Dán liên kết chia sẻ hoặc liên kết trang video.', 'Short vertical videos. Paste the share link or the video page link.'),
    },
  ];
  const current = tabs.find((t) => t.key === tab)!;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <Share2 className="h-7 w-7 text-[#FF9F1C]" />
          {v('Nguồn', 'Sources')}
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          {v(
            'Tải video từ các nền tảng về tài khoản của bạn. Mỗi tác vụ tối đa 10 phút, video riêng tư hoặc cần đăng nhập sẽ không tải được.',
            'Download videos from these platforms to your account. Each job is limited to 10 minutes. Private or login-only videos cannot be downloaded.'
          )}
        </p>
      </div>

      <div role="tablist" className="flex gap-1 border-b border-white/10">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-bold transition ${tab === t.key ? 'border-[#FF9F1C] text-[#FF9F1C]' : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <SourceForm key={tab} platforms={current.platforms} hint={current.hint} />
    </div>
  );
}

function SourceForm({ platforms, hint }: { platforms: SourcePlatform[]; hint: string }) {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [quality, setQuality] = useState<SourceQuality>('720p');
  const [owned, setOwned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detected = useMemo(() => (url.trim() ? detectSourcePlatform(url) : null), [url]);
  const wrongTab = detected !== null && !platforms.includes(detected);
  const canSubmit = !!detected && owned && !submitting;

  const submit = async () => {
    setError(null);
    if (!detected) {
      setError(v('Liên kết không hợp lệ. Chỉ nhận https từ các nền tảng được hỗ trợ.', 'Invalid link. Only https links from supported platforms are accepted.'));
      return;
    }
    if (!owned) {
      setError(v('Bạn cần xác nhận quyền sử dụng nội dung trước khi tải.', 'Confirm you have the rights to this content before downloading.'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'source',
          prompt: url.trim(),
          referenceImages: [],
          source: { url: url.trim(), quality, ownershipConfirmed: true },
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.job?.id) {
        setError(data?.error?.message ?? v('Không tạo được tác vụ tải.', 'Could not create the download job.'));
        return;
      }
      router.push(`/jobs/${data.job.id}`);
    } catch {
      setError(v('Lỗi mạng. Vui lòng thử lại.', 'Network error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const field = 'w-full rounded-xl border border-white/10 bg-[#0F172A] px-4 py-3 text-sm text-[#F8FAFC] outline-none focus:border-[#FF9F1C]';
  const label = 'mb-2 block text-xs font-bold uppercase tracking-wider text-[#94A3B8]';

  return (
    <section className="space-y-6">
      <p className="text-sm text-[#CBD5E1]">{hint}</p>
      <div className="flex flex-wrap gap-2 text-xs">
        {platforms.map((p) => (
          <span key={p} className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-[#CBD5E1]">
            <Film className="h-3 w-3" /> {PLATFORM_NAME[p]}
          </span>
        ))}
      </div>

      <div>
        <span className={label}>{v('Liên kết video', 'Video link')}</span>
        <input className={field} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
        <p className="mt-2 text-xs">
          {!url.trim() && <span className="text-[#64748B]">{v('Dán liên kết vào đây.', 'Paste the link here.')}</span>}
          {url.trim() && detected && !wrongTab && <span className="text-[#7BD36A]">{v('Nhận diện: ', 'Detected: ')}{PLATFORM_NAME[detected]}</span>}
          {url.trim() && detected && wrongTab && (
            <span className="text-[#FBBF24]">{v(`Liên kết này là ${PLATFORM_NAME[detected]}. Bạn vẫn có thể tải ở đây.`, `This is a ${PLATFORM_NAME[detected]} link. You can still download it here.`)}</span>
          )}
          {url.trim() && !detected && <span className="text-[#FCA5A5]">{v('Không nhận diện được nền tảng hợp lệ.', 'Could not recognise a supported platform.')}</span>}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className={label}>{v('Chất lượng', 'Quality')}</span>
          <select className={field} value={quality} onChange={(e) => setQuality(e.target.value as SourceQuality)}>
            <option value="720p">{v('Video 720p (MP4)', 'Video 720p (MP4)')}</option>
            <option value="1080p">{v('Video 1080p (MP4)', 'Video 1080p (MP4)')}</option>
            <option value="audio">{v('Chỉ âm thanh (MP3)', 'Audio only (MP3)')}</option>
          </select>
        </div>
        <div className="flex flex-col justify-end text-sm text-[#CBD5E1]">
          <span>
            {v('Chi phí', 'Cost')}: <strong className="text-[#7BD36A]">{v('Miễn phí', 'Free')}</strong>
          </span>
          <span className="text-xs text-[#64748B]">{v(`Tối đa ${Math.round(SOURCE_MAX_SECONDS / 60)} phút mỗi video.`, `Up to ${Math.round(SOURCE_MAX_SECONDS / 60)} minutes per video.`)}</span>
          <span className="text-xs text-[#64748B]">
            {v(
              `Hàng chờ chung: xử lý lần lượt theo thứ tự gửi. Tối đa ${SOURCE_MAX_ACTIVE_PER_USER} việc đang chờ mỗi người, ${SOURCE_MAX_PER_DAY} lượt mỗi 24 giờ. Vị trí chờ hiển thị trên trang tác vụ.`,
              `Shared queue: processed in submission order. Up to ${SOURCE_MAX_ACTIVE_PER_USER} pending jobs per person, ${SOURCE_MAX_PER_DAY} per 24 hours. Your queue position shows on the job page.`
            )}
          </span>
        </div>
      </div>

      <div className="flex gap-3 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/5 p-4 text-xs text-[#FDE68A]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="space-y-2">
          <p>
            {v(
              'Chỉ tải nội dung bạn sở hữu hoặc có quyền sử dụng, ví dụ video của chính bạn, nội dung được cấp phép Creative Commons, hoặc có sự đồng ý của chủ sở hữu. Điều khoản của từng nền tảng vẫn áp dụng.',
              'Only download content you own or have permission to use, such as your own videos, Creative Commons content, or content whose owner has agreed. Each platform\'s terms still apply.'
            )}
          </p>
          <p>
            {v('File tải về chỉ hiển thị với tài khoản của bạn. Sonnestra không đăng lại nội dung này.', 'Downloaded files are visible only to your account. Sonnestra does not republish this content.')}
          </p>
        </div>
      </div>

      <label className="flex items-start gap-3 text-sm text-[#CBD5E1]">
        <input type="checkbox" checked={owned} onChange={(e) => setOwned(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#FF9F1C]" />
        <span>{v('Tôi xác nhận đây là nội dung của tôi hoặc tôi có quyền tải và sử dụng nội dung này.', 'I confirm this is my content, or I have the right to download and use it.')}</span>
      </label>

      {error && <p className="rounded-xl border border-[#7F1D1D] bg-[#3B1D1D] px-4 py-3 text-sm text-[#FCA5A5]">{error}</p>}

      <button
        type="button"
        disabled={!canSubmit}
        onClick={submit}
        className="inline-flex items-center gap-2 rounded-full bg-[#FF9F1C] px-8 py-3 text-sm font-bold text-[#0B1220] hover:bg-[#FFB347] disabled:opacity-50"
      >
        <Download className="h-4 w-4" />
        {submitting ? v('Đang gửi...', 'Sending...') : v('Tải về tài khoản', 'Download to my account')}
      </button>
    </section>
  );
}
