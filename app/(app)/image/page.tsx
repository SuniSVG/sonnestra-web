'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { Sparkles, Download, Loader2, AlertTriangle, ImageIcon, RotateCcw, Upload, X } from 'lucide-react';
import Navbar from '@/components/Navbar';
import AuthGate from '@/components/AuthGate';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { imageCreditCostFor } from '@/config/pricing';
import type { VideoJob } from '@/lib/types';
import { createSupabaseStorageClient } from '@/lib/supabase/browser';
import {
  buildCharacterPrompt,
  buildEnrichedPrompt,
  CHARACTER_FRAMINGS,
  CHARACTER_IDEAS,
  MAX_DESCRIPTION,
  type CharacterFraming,
} from '@/lib/character/neutral-prompt';
import { pick } from '@/lib/i18n/pick';

type ImageService = 'flux' | 'minimax' | 'qwen';

// Số ảnh tham chiếu theo mô hình: FLUX 3, MiniMax H3 8, Qwen-Image 2.1 không nhận ảnh (khớp lib/reference-limits.ts)
const MAX_REFERENCES_BY_SERVICE: Record<ImageService, number> = { flux: 3, minimax: 8, qwen: 0 };
const IMAGE_SERVICE_LABEL: Record<ImageService, string> = {
  flux: 'FLUX 3 Klein',
  minimax: 'MiniMax H3 Image',
  qwen: 'Qwen-Image 2.1',
};
const IMAGE_SERVICE_HINT: Record<ImageService, { vi: string; en: string }> = {
  flux: { vi: 'Mặc định · tối đa 3 ảnh tham chiếu', en: 'Default · up to 3 references' },
  minimax: { vi: '4 MP · tối đa 8 ảnh tham chiếu', en: '4 MP · up to 8 references' },
  qwen: { vi: 'Chỉ tạo từ chữ', en: 'Text only' },
};
const MAX_REFERENCE_BYTES = 10 * 1024 * 1024;

type Ratio = '9:16' | '16:9' | '1:1';

const RATIOS: Array<{ value: Ratio; label: string; hint: string; hintEn: string }> = [
  { value: '1:1', label: '1:1', hint: 'Vuông', hintEn: 'Square' },
  { value: '9:16', label: '9:16', hint: 'Dọc', hintEn: 'Portrait' },
  { value: '16:9', label: '16:9', hint: 'Ngang', hintEn: 'Landscape' },
];

const MIN_PROMPT = 10;
const MAX_PROMPT = 1000;
const TERMINAL = ['done', 'failed', 'cancelled', 'refunded'];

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

export default function ImagePage() {
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  return (
    <>
      <Navbar />
      <AuthGate
        next="/image"
        title={v('Tạo ảnh', 'Create image')}
        description={v('Đăng nhập để tạo ảnh.', 'Sign in to create images.')}
      >
        <ImageGenerator />
      </AuthGate>
    </>
  );
}

function ImageGenerator() {
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const [prompt, setPrompt] = useState('');
  // Nhận prompt từ studio trang chủ (?prompt=...), chỉ đọc sau khi mount để tránh lệch hydrate
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('prompt');
    if (p) setPrompt(p.slice(0, MAX_PROMPT));
  }, []);
  const [aspect, setAspect] = useState<Ratio>('1:1');
  // Mô hình tạo ảnh: FLUX 3 Klein (mặc định), MiniMax H3 Image hoặc Qwen-Image 2.1
  const [imageService, setImageService] = useState<ImageService>('flux');
  const maxReferences = MAX_REFERENCES_BY_SERVICE[imageService];
  // Chế độ tạo ảnh: tự do (mặc định) hoặc nhân vật nền trung tính (prompt được tối ưu ở client)
  const [mode, setMode] = useState<'free' | 'character'>('free');
  const [framing, setFraming] = useState<CharacterFraming>('portrait');
  // Prompt đã tối ưu bằng Gemini (chỉ có sau khi bấm tạo). Reset khi người dùng sửa mô tả hoặc đổi khung.
  const [enhancing, setEnhancing] = useState(false);
  const [enhanced, setEnhanced] = useState<{ prompt: string; source: 'gemini' | 'template' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [job, setJob] = useState<VideoJob | null>(null);
  const [history, setHistory] = useState<VideoJob[]>([]);
  const [referencePreviews, setReferencePreviews] = useState<string[]>([]);
  const [referenceFiles, setReferenceFiles] = useState<File[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cost = imageCreditCostFor(imageService);
  const trimmed = prompt.trim();
  const isCharacter = mode === 'character';
  const charBuild = isCharacter ? buildCharacterPrompt({ description: trimmed, framing }) : null;
  const promptOk = isCharacter
    ? charBuild !== null && charBuild.ok
    : trimmed.length >= MIN_PROMPT && trimmed.length <= MAX_PROMPT;
  const busy = submitting || (job !== null && !TERMINAL.includes(job.status));
  // Tác vụ đã xong: không cho gửi lại cho đến khi bấm "Ảnh mới", tránh gửi trùng do bấm nhầm
  const finished = job !== null && TERMINAL.includes(job.status);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/jobs');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.jobs)) {
        setHistory((data.jobs as VideoJob[]).filter((j) => j.kind === 'image').slice(0, 12));
      }
    } catch {
      /* bỏ qua: lịch sử chỉ là phần phụ */
    }
  };

  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  };

  const poll = (id: string) => {
    stopPolling();
    const tick = async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        if (!res.ok) return;
        const data = await res.json();
        const j = data.job as VideoJob;
        setJob(j);
        if (TERMINAL.includes(j.status)) {
          stopPolling();
          void loadHistory();
        }
      } catch {
        /* thử lại ở lần tick sau */
      }
    };
    void tick();
    pollRef.current = setInterval(tick, 6000);
  };

  useEffect(() => {
    void loadHistory();
    return () => stopPolling();
  }, []);

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Chép ra mảng TRƯỚC khi xóa input. Xóa value làm FileList gốc bị rỗng,
    // nếu đọc sau thì không còn ảnh nào và người dùng không thấy gì xảy ra.
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    if (referenceFiles.length + files.length > maxReferences) {
      setErrorMsg(
        v(
          `Bạn chỉ có thể tải lên tối đa ${maxReferences} ảnh tham chiếu.`,
          `You can upload up to ${maxReferences} reference images.`
        )
      );
      return;
    }
    const newPreviews: string[] = [];
    const newFiles: File[] = [];
    for (const file of files) {
      if (file.size > MAX_REFERENCE_BYTES) {
        setErrorMsg(v(`Tệp "${file.name}" vượt quá kích thước 10MB.`, `File "${file.name}" is larger than 10MB.`));
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setErrorMsg(
          v(`Tệp "${file.name}" không đúng định dạng JPG/PNG/WebP.`, `File "${file.name}" is not a JPG, PNG or WebP image.`)
        );
        return;
      }
      newPreviews.push(URL.createObjectURL(file));
      newFiles.push(file);
    }
    setErrorMsg(null);
    setReferencePreviews((prev) => [...prev, ...newPreviews]);
    setReferenceFiles((prev) => [...prev, ...newFiles]);
  };

  /** Đổi mô hình. Qwen không nhận ảnh tham chiếu nên bỏ hết; mô hình khác thì cắt bớt ảnh vượt giới hạn mới. */
  const handleImageServiceChange = (next: ImageService) => {
    if (busy || next === imageService) return;
    setImageService(next);
    setEnhanced(null);
    setErrorMsg(null);
    const limit = MAX_REFERENCES_BY_SERVICE[next];
    if (referenceFiles.length > limit) {
      referencePreviews.slice(limit).forEach((url) => URL.revokeObjectURL(url));
      setReferencePreviews((prev) => prev.slice(0, limit));
      setReferenceFiles((prev) => prev.slice(0, limit));
    }
  };

  const removeReference = (index: number) => {
    setReferencePreviews((prev) => {
      const url = prev[index];
      if (url) URL.revokeObjectURL(url);
      return prev.filter((_, i) => i !== index);
    });
    setReferenceFiles((prev) => prev.filter((_, i) => i !== index));
  };

  /** Tải ảnh tham chiếu lên Storage bằng signed URL do server cấp. Trả về đường dẫn trong bucket. */
  const uploadReferences = async (files: File[]): Promise<string[]> => {
    if (files.length === 0) return [];
    let prep: Response;
    try {
      prep = await fetch('/api/uploads/reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: files.map((f) => ({ mime: f.type, size: f.size })) }),
      });
    } catch {
      throw new Error(v('Không kết nối được máy chủ để tải ảnh lên.', 'Could not reach the server to upload images.'));
    }
    const prepData = await prep.json().catch(() => ({}));
    if (!prep.ok)
      throw new Error(
        prepData.error?.message || v('Không chuẩn bị được việc tải ảnh lên.', 'Could not prepare the image upload.')
      );

    const supabase = createSupabaseStorageClient();
    const paths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const { path, token } = prepData.uploads[i];
      const { error } = await supabase.storage
        .from('reference-images')
        .uploadToSignedUrl(path, token, files[i], { contentType: files[i].type });
      if (error)
        throw new Error(
          v(
            `Tải ảnh "${files[i].name}" thất bại: ${error.message}`,
            `Failed to upload "${files[i].name}": ${error.message}`
          )
        );
      paths.push(path);
    }
    return paths;
  };

  const submit = async () => {
    setErrorMsg(null);
    if (charBuild && !charBuild.ok) {
      setErrorMsg(v(charBuild.reason.vi, charBuild.reason.en));
      return;
    }
    if (!promptOk) {
      setErrorMsg(
        v(
          `Mô tả ảnh cần từ ${MIN_PROMPT} đến ${MAX_PROMPT} ký tự.`,
          `The description must be between ${MIN_PROMPT} and ${MAX_PROMPT} characters.`
        )
      );
      return;
    }
    // Chế độ nhân vật: Gemini làm giàu mô tả (máy chủ), rồi dựng prompt cuối với ràng buộc cố định.
    // Nếu Gemini lỗi hoặc chưa cấu hình, dùng mô tả gốc: vẫn tạo được ảnh.
    let finalPrompt = trimmed;
    let finalAspect: Ratio = aspect;
    if (isCharacter && charBuild && charBuild.ok) {
      setEnhancing(true);
      let description = trimmed;
      let source: 'gemini' | 'template' = 'template';
      try {
        const r = await fetch('/api/character/enhance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ description: trimmed, framing }),
        });
        if (r.ok) {
          const d = await r.json();
          if (typeof d.description === 'string' && d.description.length > 0) description = d.description;
          if (d.source === 'gemini') source = 'gemini';
        }
      } catch {
        /* mất mạng khi tối ưu: dùng mô tả gốc */
      } finally {
        setEnhancing(false);
      }
      const built = buildEnrichedPrompt({ description, framing });
      const chosen = built.ok ? built : charBuild;
      if (chosen.ok) {
        finalPrompt = chosen.prompt;
        finalAspect = chosen.aspectRatio;
        setEnhanced({ prompt: chosen.prompt, source: built.ok ? source : 'template' });
      }
    }
    setSubmitting(true);
    try {
      let referencePaths: string[];
      try {
        referencePaths = await uploadReferences(referenceFiles);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : v('Không tải được ảnh tham chiếu.', 'Could not load the reference images.')
        );
        return;
      }
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'image',
          imageService,
          prompt: finalPrompt,
          aspectRatio: finalAspect,
          referenceImages: referencePaths,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || v('Không tạo được ảnh. Thử lại sau.', 'Could not create the image. Please try again later.'));
        return;
      }
      setJob(data.job as VideoJob);
      poll(data.job.id);
    } catch {
      setErrorMsg(v('Lỗi kết nối máy chủ khi gửi yêu cầu.', 'Connection error while sending the request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    stopPolling();
    setJob(null);
    setErrorMsg(null);
  };

  const imageUrl = job?.status === 'done' ? `/api/videos/${job.id}` : null;

  return (
    <main className="min-h-[calc(100vh-68px)] bg-[#0A1020] text-[#F8FAFC]">
      <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Cột nhập liệu */}
        <section className="space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#26324D] bg-[#111A2D] px-3 py-1 text-xs text-[#94A3B8]">
              <Sparkles className="w-3.5 h-3.5 text-[#34D399]" /> {IMAGE_SERVICE_LABEL[imageService]}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">{v('Tạo ảnh từ mô tả', 'Create an image from a description')}</h1>
            <p className="mt-2 text-sm text-[#94A3B8]">
              {v(
                'Viết mô tả rõ ràng: chủ thể, ánh sáng, nền, phong cách. Tiếng Anh thường cho kết quả tốt hơn.',
                'Write a clear description: subject, lighting, background, style. English usually gives better results.'
              )}
            </p>
          </div>

          {/* Phần miễn phí: đi tới trang tạo ảnh miễn phí riêng */}
          <Link
            href="/create/free/image"
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#34D399]/40 bg-[#34D399]/5 p-4 hover:border-[#34D399] transition-colors"
          >
            <div>
              <p className="text-sm font-bold text-[#F8FAFC]">{v('Dùng thử miễn phí', 'Try it free')}</p>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                {v('Tạo 5 ảnh mỗi ngày, không tốn token. Cần xác nhận email.', 'Create 5 images a day at no token cost. Email confirmation required.')}
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#34D399] px-3 py-2 text-xs font-bold text-[#0A1020]">
              <Sparkles className="w-3.5 h-3.5" /> {v('Tạo ảnh miễn phí', 'Create free image')}
            </span>
          </Link>

          <div className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5 space-y-4">
            <div>
              <span className="text-xs font-medium text-[#94A3B8]">{v('Mô hình', 'Model')}</span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['flux', 'minimax', 'qwen'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={busy}
                    onClick={() => handleImageServiceChange(m)}
                    className={`rounded-xl border py-2.5 px-2 text-center transition disabled:opacity-50 ${
                      imageService === m
                        ? 'border-[#FF9F1C] bg-[#FF9F1C]/10 text-[#F8FAFC]'
                        : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{IMAGE_SERVICE_LABEL[m]}</span>
                    <span className="block text-[10px] opacity-70 leading-tight">
                      {v(IMAGE_SERVICE_HINT[m].vi, IMAGE_SERVICE_HINT[m].en)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-[#94A3B8]">{v('Chế độ', 'Mode')}</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 'free', label: v('Tự do', 'Free'), hint: v('Mô tả bất kỳ', 'Any description') },
                    {
                      value: 'character',
                      label: v('Nhân vật trung tính', 'Neutral character'),
                      hint: v('Nền xám, mặt bình thản', 'Grey backdrop, calm face'),
                    },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    disabled={busy}
                    onClick={() => setMode(m.value)}
                    className={`rounded-xl border py-2.5 text-center transition disabled:opacity-50 ${
                      mode === m.value
                        ? 'border-[#34D399] bg-[#34D399]/10 text-[#F8FAFC]'
                        : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{m.label}</span>
                    <span className="block text-[10px] opacity-70">{m.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            {isCharacter && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  {CHARACTER_FRAMINGS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setFraming(f.value);
                        setEnhanced(null);
                      }}
                      className={`rounded-xl border py-2 px-2 text-center transition disabled:opacity-50 ${
                        framing === f.value
                          ? 'border-[#34D399] bg-[#34D399]/10 text-[#F8FAFC]'
                          : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      <span className="block text-sm font-semibold">{v(f.label, f.labelEn)}</span>
                      <span className="block text-[10px] opacity-70 leading-tight">{v(f.hint, f.hintEn)}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#64748B] leading-relaxed">
                  {v(
                    'Nền xám trơn và biểu cảm bình thản, dùng làm ảnh tham chiếu để nhận diện nhân vật. Mô tả tiếng Anh cho kết quả nhận diện tốt hơn.',
                    'Plain grey backdrop and a calm, neutral face, for a reference image that identifies the character. English descriptions work better.'
                  )}
                </p>
              </div>
            )}

            <label className="block">
              <span className="text-xs font-medium text-[#94A3B8]">{v('Mô tả ảnh', 'Image description')}</span>
              <textarea
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  setEnhanced(null);
                }}
                disabled={busy}
                maxLength={isCharacter ? MAX_DESCRIPTION : MAX_PROMPT}
                rows={6}
                placeholder={
                  isCharacter
                    ? 'Ví dụ: young woman with short silver hair, round glasses, navy wool sweater'
                    : 'Ví dụ: studio portrait of a young woman in a cream tweed blazer, soft window light, neutral grey backdrop'
                }
                className="mt-1.5 w-full resize-none rounded-xl bg-[#0A1020] border border-[#26324D] p-3 text-sm leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#34D399] focus:ring-2 focus:ring-[#34D399]/20 disabled:opacity-60"
              />
              <span className="mt-1 flex justify-between text-[11px] text-[#64748B]">
                <span>
                  {trimmed.length < MIN_PROMPT
                    ? v(`Tối thiểu ${MIN_PROMPT} ký tự`, `At least ${MIN_PROMPT} characters`)
                    : v('Sẵn sàng', 'Ready')}
                </span>
                <span>{prompt.length}/{isCharacter ? MAX_DESCRIPTION : MAX_PROMPT}</span>
              </span>
            </label>

            {isCharacter && charBuild && !charBuild.ok && trimmed.length >= MIN_PROMPT && (
              <p className="flex items-start gap-1.5 text-[11px] text-[#FBBF24]">
                <AlertTriangle className="w-3.5 h-3.5 mt-px shrink-0" /> {v(charBuild.reason.vi, charBuild.reason.en)}
              </p>
            )}
            {isCharacter &&
              charBuild &&
              charBuild.ok &&
              charBuild.warnings.map((w) => (
                <p key={w.vi} className="flex items-start gap-1.5 text-[11px] text-[#FBBF24]">
                  <AlertTriangle className="w-3.5 h-3.5 mt-px shrink-0" /> {v(w.vi, w.en)}
                </p>
              ))}

            {maxReferences > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#94A3B8] flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#34D399]" /> {v('Ảnh tham chiếu (tùy chọn)', 'Reference images (optional)')}
                </span>
                <span className="text-[11px] text-[#64748B]">
                  {referenceFiles.length} / {maxReferences} {v('ảnh', 'images')}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                {v(
                  `${IMAGE_SERVICE_LABEL[imageService]} sẽ bám theo ảnh này để giữ nhân vật, trang phục hoặc phong cách. JPG, PNG hoặc WebP, tối đa 10MB mỗi ảnh.`,
                  `${IMAGE_SERVICE_LABEL[imageService]} will follow these images to keep the character, outfit or style. JPG, PNG or WebP, up to 10MB each.`
                )}
              </p>
              <div className="grid grid-cols-3 gap-3">
                {referencePreviews.map((url, idx) => (
                  <div key={url} className="relative aspect-square overflow-hidden rounded-xl border border-[#26324D] bg-[#0A1020]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={v(`Ảnh tham chiếu ${idx + 1}`, `Reference image ${idx + 1}`)}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeReference(idx)}
                      disabled={busy}
                      title={v('Xóa ảnh này', 'Remove this image')}
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-[#F87171] disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {referenceFiles.length < maxReferences && (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#26324D] bg-[#0A1020]/50 p-3 text-center hover:border-[#34D399] hover:bg-[#162238] transition-colors">
                    <Upload className="mb-1 h-5 w-5 text-[#94A3B8]" />
                    <span className="text-[11px] text-[#94A3B8]">{v('Thêm ảnh', 'Add image')}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={busy}
                      onChange={handleReferenceUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
            )}

            <div>
              <span className="text-xs font-medium text-[#94A3B8]">{v('Gợi ý nhanh', 'Quick ideas')}</span>
              <div className="mt-1.5 flex flex-col gap-1.5">
                {(isCharacter ? CHARACTER_IDEAS : SUGGESTIONS).map((s) => (
                  <button
                    key={s.vi}
                    type="button"
                    disabled={busy}
                    onClick={() => setPrompt(v(s.vi, s.en))}
                    className="text-left text-xs rounded-lg border border-[#26324D] px-3 py-2 text-[#CBD5E1] hover:border-[#34D399] hover:bg-[#162238] transition disabled:opacity-50"
                  >
                    {v(s.vi, s.en)}
                  </button>
                ))}
              </div>
            </div>

            {!isCharacter && (
            <div>
              <span className="text-xs font-medium text-[#94A3B8]">{v('Tỉ lệ khung', 'Aspect ratio')}</span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {RATIOS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    disabled={busy}
                    onClick={() => setAspect(r.value)}
                    className={`rounded-xl border py-2.5 text-center transition disabled:opacity-50 ${
                      aspect === r.value
                        ? 'border-[#34D399] bg-[#34D399]/10 text-[#F8FAFC]'
                        : 'border-[#26324D] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{r.label}</span>
                    <span className="block text-[10px] opacity-70">{v(r.hint, r.hintEn)}</span>
                  </button>
                ))}
              </div>
            </div>
            )}

            {isCharacter && charBuild?.ok && (
              <details className="rounded-xl border border-[#26324D] bg-[#0A1020] p-3 text-xs text-[#94A3B8]">
                <summary className="cursor-pointer text-[#CBD5E1]">
                  {v('Xem prompt đã tối ưu', 'View optimised prompt')}
                </summary>
                <p className="mt-2 leading-relaxed break-words">{enhanced ? enhanced.prompt : charBuild.prompt}</p>
                <p className="mt-2 text-[11px] text-[#64748B]">
                  {enhanced
                    ? enhanced.source === 'gemini'
                      ? v('Đã tối ưu bằng Gemini 3.5 Flash.', 'Optimised with Gemini 3.5 Flash.')
                      : v('Gemini chưa sẵn sàng, đang dùng prompt mẫu.', 'Gemini unavailable, using the template prompt.')
                    : v('Sẽ tối ưu bằng Gemini 3.5 Flash khi bấm tạo.', 'Will be optimised with Gemini 3.5 Flash when you create.')}
                </p>
              </details>
            )}

            <div className="flex items-center justify-between border-t border-[#1E293B] pt-4">
              <span className="text-xs text-[#94A3B8]">
                {v('Chi phí:', 'Cost:')} <b className="text-[#FF9F1C]">{cost} {v('token', 'tokens')}</b> / {v('ảnh', 'image')}
              </span>
              <button
                type="button"
                onClick={submit}
                disabled={busy || enhancing || !promptOk || finished}
                className="btn-primary btn-sm gap-2 disabled:opacity-50"
              >
                {submitting || enhancing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {enhancing
                  ? v('Đang tối ưu prompt…', 'Optimising prompt…')
                  : submitting
                  ? v('Đang gửi…', 'Sending…')
                  : isCharacter
                    ? v('Tạo nhân vật', 'Create character')
                    : v('Tạo ảnh', 'Create image')}
              </button>
            </div>

            {finished && (
              <p className="text-xs text-[#94A3B8]">
                {v(
                  'Ảnh đã xong. Bấm "Ảnh mới" để làm mới trước khi tạo tiếp, tránh gửi trùng.',
                  'Image is ready. Click "New image" to reset before creating another, to avoid duplicate submissions.'
                )}
              </p>
            )}

            {errorMsg && (
              <p className="flex items-start gap-1.5 text-xs text-[#FBBF24]">
                <AlertTriangle className="w-3.5 h-3.5 mt-px shrink-0" /> {errorMsg}
              </p>
            )}
          </div>
        </section>

        {/* Cột kết quả */}
        <section className="space-y-6">
          <div className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5 min-h-[420px] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{v('Kết quả', 'Result')}</h2>
              {job && (
                <button
                  type="button"
                  onClick={() => {
                    reset();
                    setPrompt('');
                  }}
                  disabled={busy}
                  className="flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {v('Ảnh mới', 'New image')}
                </button>
              )}
            </div>

            <div className="mt-4 flex-1 grid place-items-center">
              {!job && (
                <div className="text-center text-[#64748B]">
                  <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-60" />
                  <p className="text-sm">{v('Ảnh sẽ hiện ở đây sau khi tạo.', 'Your image will appear here once created.')}</p>
                </div>
              )}

              {job && !imageUrl && job.status !== 'failed' && job.status !== 'refunded' && job.status !== 'cancelled' && (
                <div className="text-center space-y-3">
                  <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#34D399]" />
                  <p className="text-sm text-[#CBD5E1]">
                    {job.status === 'running'
                      ? v(`${IMAGE_SERVICE_LABEL[imageService]} đang vẽ ảnh…`, `${IMAGE_SERVICE_LABEL[imageService]} is drawing the image…`)
                      : v('Đang chờ trong hàng đợi…', 'Waiting in the queue…')}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    {v('Mã tác vụ:', 'Job ID:')} {job.id}
                  </p>
                </div>
              )}

              {imageUrl && (
                <div className="w-full space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={job?.prompt ?? 'AI image'}
                    className="w-full max-h-[70vh] object-contain rounded-xl bg-[#0A1020]"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#94A3B8] line-clamp-2">{job?.prompt}</p>
                    <a
                      href={imageUrl}
                      download={`sonnestra_anh_${job?.id}.png`}
                      className="shrink-0 flex items-center gap-1.5 rounded-full border border-[#26324D] px-3 py-1.5 text-xs hover:bg-[#1A2540]"
                    >
                      <Download className="w-3.5 h-3.5" /> {v('Tải PNG', 'Download PNG')}
                    </a>
                  </div>
                </div>
              )}

              {job && (job.status === 'failed' || job.status === 'refunded' || job.status === 'cancelled') && (
                <div className="text-center space-y-2 max-w-sm">
                  <AlertTriangle className="w-8 h-8 mx-auto text-[#FBBF24]" />
                  <p className="text-sm text-[#FCD34D]">
                    {job.status === 'refunded'
                      ? v(`Tạo ảnh lỗi. Đã hoàn ${job.credit_cost} token về số dư.`, `Image creation failed. ${job.credit_cost} tokens were returned to your balance.`)
                      : job.status === 'cancelled'
                        ? v('Đã hủy tác vụ.', 'Job cancelled.')
                        : v('Tạo ảnh lỗi.', 'Image creation failed.')}
                  </p>
                  {job.error && <p className="text-xs text-[#94A3B8]">{job.error}</p>}
                </div>
              )}
            </div>
          </div>

          {history.length > 0 && (
            <div className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5">
              <h2 className="text-sm font-semibold mb-3">{v('Ảnh gần đây', 'Recent images')}</h2>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {history.map((h) => (
                  <Link
                    key={h.id}
                    href={`/jobs/${h.id}`}
                    className="group relative block aspect-square overflow-hidden rounded-lg border border-[#26324D] bg-[#0A1020] hover:border-[#34D399]"
                  >
                    {h.status === 'done' ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/videos/${h.id}`}
                        alt={h.prompt}
                        loading="lazy"
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <span className="grid h-full place-items-center text-[10px] text-[#64748B] px-1 text-center">{h.status}</span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
