'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import CreateModeSwitch from '@/components/CreateModeSwitch';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { FREE_VIDEO } from '@/config/free-video';
import { generateFreeVideo } from '@/lib/free-video/generate';
import { AlertCircle, ArrowLeft, Download, Film, Sparkles, Upload, X } from 'lucide-react';

interface Quota {
  used: number;
  limit: number;
  remaining: number;
}

const PROMPT_MAX = 500;

function FreeVideoContent() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const notes = en ? FREE_VIDEO.notesEn : FREE_VIDEO.notes;
  const [quota, setQuota] = useState<Quota | null>(null);
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const loadQuota = useCallback(async () => {
    try {
      const res = await fetch('/api/free-video', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.quota) setQuota(body.quota);
    } catch {
      // Không chặn trang nếu chưa tải được số lượt; máy chủ vẫn kiểm tra khi bấm tạo.
    }
  }, []);

  useEffect(() => {
    loadQuota();
  }, [loadQuota]);

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(v('Chỉ nhận file ảnh (JPG, PNG, WEBP).', 'Only image files are accepted (JPG, PNG, WEBP).'));
      return;
    }
    if (file.size > FREE_VIDEO.maxImageBytes) {
      setError(v('Ảnh tối đa 10 MB.', 'Images must be 10 MB or smaller.'));
      return;
    }
    setError(null);
    setImage(file);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running) return;

    const text = prompt.trim();
    if (!text) {
      setError(v('Vui lòng nhập mô tả cho video.', 'Please enter a description for the video.'));
      return;
    }

    setRunning(true);
    setError(null);
    setVideoUrl(null);
    setStatus(v('Đang xác nhận lượt miễn phí...', 'Checking your free quota...'));

    try {
      // Máy chủ ghi nhận lượt trước. Nếu hết lượt, trình duyệt không gọi Space.
      const res = await fetch('/api/free-video', { method: 'POST' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.error?.message || v('Không thể bắt đầu tạo video.', 'Could not start the video.'));
      }
      setQuota(body.quota);

      const url = await generateFreeVideo(text, image, setStatus, en);
      setVideoUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : v('Đã có lỗi xảy ra. Vui lòng thử lại.', 'Something went wrong. Please try again.'));
    } finally {
      setStatus('');
      setRunning(false);
      loadQuota();
    }
  };

  const noQuota = quota !== null && quota.remaining <= 0;
  const canSubmit = !running && !noQuota && prompt.trim().length > 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <Link href="/create" className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F8FAFC]">
        <ArrowLeft className="w-4 h-4" />
        <span>{v('Quay lại tạo video', 'Back to video creation')}</span>
      </Link>

      <CreateModeSwitch active="video" />

      <h1 className="mt-6 text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">{v('Tạo video miễn phí', 'Create a free video')}</h1>
      <p className="mt-2 text-sm text-[#94A3B8]">
        {v(
          `Mỗi tài khoản được tạo ${FREE_VIDEO.userDailyLimit} video ${FREE_VIDEO.durationSeconds} giây mỗi ngày. Lượt mới được cấp lúc 00:00 giờ Việt Nam.`,
          `Each account can create ${FREE_VIDEO.userDailyLimit} ${FREE_VIDEO.durationSeconds}-second videos per day. New quota is granted at 00:00 Vietnam time.`
        )}
      </p>

      <div className="mt-6 rounded-2xl border border-[#FF9F1C]/30 bg-[#FF9F1C]/5 p-4 space-y-2 text-sm text-[#F8FAFC]/90 leading-relaxed">
        {notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>

      {quota && (
        <p className="mt-4 text-sm font-semibold text-[#FF9F1C]">
          {v('Hôm nay còn', 'Remaining today:')} {quota.remaining}/{quota.limit} {v('lượt', 'uses')}
        </p>
      )}

      <form onSubmit={handleGenerate} className="mt-6 space-y-5">
        <div>
          <label htmlFor="free-prompt" className="block text-sm font-semibold mb-2">
            {v('Mô tả video', 'Video description')}
          </label>
          <textarea
            id="free-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value.slice(0, PROMPT_MAX))}
            rows={4}
            placeholder={v('Ví dụ: Một chú mèo cam đi dạo trên bờ biển lúc hoàng hôn, ánh sáng ấm áp', 'For example: an orange cat walking along the beach at sunset, warm light')}
            className="w-full rounded-xl bg-[#111B2E] border border-white/10 p-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#FF9F1C]"
            disabled={running}
          />
          <p className="mt-1 text-right text-xs text-[#64748B]">
            {prompt.length}/{PROMPT_MAX}
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold mb-2">{v('Ảnh tham chiếu (không bắt buộc)', 'Reference image (optional)')}</p>
          {image ? (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#111B2E] border border-white/10 px-3 py-2 text-sm">
              <span className="truncate">{image.name}</span>
              <button
                type="button"
                onClick={() => setImage(null)}
                disabled={running}
                className="text-[#94A3B8] hover:text-[#F8FAFC]"
                aria-label={v('Bỏ ảnh', 'Remove image')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 px-3 py-4 text-sm text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{v('Chọn ảnh (tối đa 10 MB)', 'Choose an image (max 10 MB)')}</span>
              <input type="file" accept="image/*" onChange={handleImage} disabled={running} className="sr-only" />
            </label>
          )}
        </div>

        <button type="submit" disabled={!canSubmit} className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed">
          <Sparkles className="w-4 h-4" />
          <span>
            {running
              ? v('Đang tạo video...', 'Creating video...')
              : noQuota
                ? v('Đã hết lượt hôm nay', 'No uses left today')
                : v('Tạo video miễn phí', 'Create free video')}
          </span>
        </button>
      </form>

      {running && status && <p className="mt-4 text-sm text-[#94A3B8]">{status}</p>}

      {error && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {videoUrl && (
        <div className="mt-8 glass rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
            <Film className="w-4 h-4 text-[#FF9F1C]" />
            <span>{v('Video của bạn', 'Your video')}</span>
          </div>
          <video src={videoUrl} controls playsInline className="w-full rounded-xl bg-black" />
          <a href={videoUrl} target="_blank" rel="noopener noreferrer" download className="mt-3 inline-flex items-center gap-2 text-sm text-[#FF9F1C] hover:underline">
            <Download className="w-4 h-4" />
            <span>{v('Tải video về', 'Download video')}</span>
          </a>
        </div>
      )}
    </div>
  );
}

export default function FreeVideoPage() {
  const en = useLocale() === 'en';
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <AuthGate
          next="/create/free"
          title={en ? 'Sign in to create a free video' : 'Đăng nhập để tạo video miễn phí'}
          description={
            en
              ? 'The free plan is for registered accounts with a confirmed email. Sign in or create an account to start.'
              : 'Bản miễn phí dành cho tài khoản đã đăng ký và xác nhận email. Đăng nhập hoặc tạo tài khoản để bắt đầu.'
          }
        >
          <FreeVideoContent />
        </AuthGate>
      </main>
      <Footer />
    </div>
  );
}
