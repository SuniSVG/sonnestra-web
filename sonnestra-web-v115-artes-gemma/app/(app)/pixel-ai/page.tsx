'use client';

import React, { Suspense, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pixelCreditCost, PIXEL_MAX_ANIMATION_FRAMES } from '@/config/pricing';
import { createSupabaseStorageClient } from '@/lib/supabase/browser';
import { pick } from '@/lib/i18n/pick';

type Mode = 'generate' | 'upload';
type Layout = 'single' | 'directions8' | 'animation';
const SIZES = [16, 24, 32, 48, 64, 128] as const;

export default function PixelAiPage() {
  const locale = useLocale();
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">{pick(locale, { en: 'Loading...', vi: 'Đang tải...' })}</div>}>
          <AuthGate
            next="/pixel-ai"
            title={pick(locale, { en: 'Sign in to make pixel art', vi: 'Đăng nhập để pixel hóa ảnh' })}
            description={
              pick(locale, { en: 'Generate or upload an image, then convert it to pixel art with the size and palette you choose.', vi: 'Vẽ hoặc tải ảnh lên, rồi chuyển thành pixel art với kích thước và bảng màu bạn chọn.' })
            }
          >
            <PixelAiForm />
          </AuthGate>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

function PixelAiForm() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const router = useRouter();

  const [mode, setMode] = useState<Mode>('generate');
  const [prompt, setPrompt] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [layout, setLayout] = useState<Layout>('single');
  const [frames, setFrames] = useState(4);
  const [view, setView] = useState<'side' | 'front' | 'three_quarter'>('side');
  const [cellSize, setCellSize] = useState<(typeof SIZES)[number]>(32);
  const [colors, setColors] = useState(16);
  const [removeBg, setRemoveBg] = useState(true);
  const [imageService, setImageService] = useState<'flux' | 'minimax'>('flux');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cost = pixelCreditCost({ mode, layout, frames, imageService });

  const uploadFile = async (f: File): Promise<string> => {
    const prep = await fetch('/api/uploads/reference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: [{ mime: f.type, size: f.size }] }),
    });
    const data = await prep.json().catch(() => ({}));
    if (!prep.ok) throw new Error(data.error?.message || v('Không chuẩn bị được việc tải ảnh lên.', 'Could not prepare the upload.'));
    const { path, token } = data.uploads[0];
    const { error: upErr } = await createSupabaseStorageClient()
      .storage.from('reference-images')
      .uploadToSignedUrl(path, token, f, { contentType: f.type });
    if (upErr) throw new Error(v(`Tải ảnh thất bại: ${upErr.message}`, `Upload failed: ${upErr.message}`));
    return path;
  };

  const submit = async () => {
    setError(null);
    if (mode === 'generate' && prompt.trim().length < 10) {
      setError(v('Mô tả nhân vật phải có ít nhất 10 ký tự.', 'The character description must be at least 10 characters.'));
      return;
    }
    if (mode === 'upload' && !file) {
      setError(v('Chọn một ảnh để pixel hóa.', 'Choose an image to pixelate.'));
      return;
    }
    if (mode === 'upload' && file && !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError(v('Chỉ nhận PNG, JPEG hoặc WebP.', 'Only PNG, JPEG or WebP files are accepted.'));
      return;
    }
    setSubmitting(true);
    try {
      const referenceImages = mode === 'upload' && file ? [await uploadFile(file)] : [];
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'pixel',
          prompt: mode === 'generate' ? prompt.trim() : '',
          referenceImages,
          pixel: {
            mode,
            cellSize,
            colors,
            removeBg,
            cleanup: true,
            layout: mode === 'generate' ? layout : 'single',
            ...(mode === 'generate' && layout === 'animation' ? { frames } : {}),
            view,
            imageService,
          },
          duration: '5s',
          aspectRatio: '1:1',
          resolution: '720p',
          style: 'cinematic',
          pipeline: 'text_to_video',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.job?.id) {
        setError(data?.error?.message ?? v('Không tạo được job pixel.', 'Could not create the pixel job.'));
        return;
      }
      router.push(`/jobs/${data.job.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : v('Lỗi mạng. Vui lòng thử lại.', 'Network error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const field = 'w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-4 py-3 text-sm text-[#F8FAFC] focus:border-[#FF9F1C] outline-none';
  const label = 'text-xs font-bold uppercase tracking-wider text-[#94A3B8] block mb-2';

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">{v('Pixel hóa ảnh AI', 'AI pixel art')}</h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          {v(
            'Ảnh được vẽ ở độ phân giải cao, sau đó tách nền, cắt sát nhân vật, thu nhỏ bằng box filter và giảm bảng màu. Bạn có thể đổi kích thước và số màu sau khi xem kết quả.',
            'Images are drawn at high resolution, then the background is removed, the subject is cropped, downscaled with a box filter and the palette is reduced. You can change the size and palette after seeing the result.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(['generate', 'upload'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`py-3 rounded-xl border text-sm font-bold transition-colors ${mode === m ? 'border-[#FF9F1C] bg-[#FF9F1C]/10 text-[#FF9F1C]' : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'}`}
          >
            {m === 'generate' ? v('Vẽ bằng AI', 'Generate with AI') : v('Tải ảnh lên', 'Upload an image')}
          </button>
        ))}
      </div>

      {mode === 'generate' ? (
        <div>
          <span className={label}>{v('Mô tả nhân vật', 'Character description')}</span>
          <textarea className={`${field} min-h-[110px]`} value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={1000} placeholder={v('Ví dụ: hiệp sĩ mặc giáp bạc, cầm kiếm ngắn, áo choàng đỏ', 'Example: a knight in silver armor holding a short sword, red cape')} />
        </div>
      ) : (
        <div>
          <span className={label}>{v('Ảnh gốc (PNG, JPEG hoặc WebP)', 'Source image (PNG, JPEG or WebP)')}</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm text-[#94A3B8]" />
          <p className="mt-2 text-xs text-[#94A3B8]">{v('Ảnh tốt nhất có nhân vật ở giữa, nền đơn sắc.', 'Best results: subject centered on a plain background.')}</p>
        </div>
      )}

      {mode === 'generate' && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <span className={label}>{v('Bố cục', 'Layout')}</span>
            <select className={field} value={layout} onChange={(e) => setLayout(e.target.value as Layout)}>
              <option value="single">{v('Một khung', 'Single sprite')}</option>
              <option value="directions8">{v('8 hướng (sheet 4×2)', '8 directions (4×2 sheet)')}</option>
              <option value="animation">{v('Hoạt ảnh (dãy khung)', 'Animation (strip)')}</option>
            </select>
          </div>
          {layout === 'animation' && (
            <div>
              <span className={label}>{v('Số khung', 'Frames')}</span>
              <select className={field} value={frames} onChange={(e) => setFrames(Number(e.target.value))}>
                {Array.from({ length: PIXEL_MAX_ANIMATION_FRAMES }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <span className={label}>{v('Góc nhìn', 'View')}</span>
            <select className={field} value={view} onChange={(e) => setView(e.target.value as typeof view)}>
              <option value="side">{v('Nghiêng (side)', 'Side')}</option>
              <option value="front">{v('Chính diện (front)', 'Front')}</option>
              <option value="three_quarter">{v('Ba phần tư', 'Three-quarter')}</option>
            </select>
          </div>
          <div>
            <span className={label}>{v('Mô hình vẽ', 'Drawing model')}</span>
            <select className={field} value={imageService} onChange={(e) => setImageService(e.target.value as typeof imageService)}>
              <option value="flux">FLUX 3 Klein</option>
              <option value="minimax">MiniMax H3 Image</option>
            </select>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <span className={label}>{v('Kích thước ô (px)', 'Cell size (px)')}</span>
          <select className={field} value={cellSize} onChange={(e) => setCellSize(Number(e.target.value) as (typeof SIZES)[number])}>
            {SIZES.map((s) => (
              <option key={s} value={s}>{s}×{s}</option>
            ))}
          </select>
        </div>
        <div>
          <span className={label}>{v('Số màu tối đa', 'Maximum colors')}: {colors}</span>
          <input type="range" min={8} max={32} value={colors} onChange={(e) => setColors(Number(e.target.value))} className="w-full accent-[#FF9F1C]" />
        </div>
      </div>

      <label className="flex items-center gap-3 text-sm text-[#CBD5E1]">
        <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} className="accent-[#FF9F1C] w-4 h-4" />
        {v('Xóa nền (nền trong suốt)', 'Remove background (transparent)')}
      </label>

      {error && <p className="text-sm text-[#FCA5A5] bg-[#3B1D1D] border border-[#7F1D1D] rounded-xl px-4 py-3">{error}</p>}

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-[#94A3B8]">
          {v('Chi phí dự kiến', 'Estimated cost')}: <span className="font-bold text-[#F8FAFC]">{cost} credit</span>
        </p>
        <button
          type="button"
          disabled={submitting}
          onClick={submit}
          className="bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-60 text-[#0B1220] px-8 py-3 rounded-full font-bold text-sm"
        >
          {submitting ? v('Đang gửi...', 'Sending...') : v('Pixel hóa', 'Make pixel art')}
        </button>
      </div>
    </div>
  );
}
