'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Download, Loader2, AlertTriangle, ImageIcon, RotateCcw, Upload, X } from 'lucide-react';
import Navbar from '@/components/Navbar';
import AuthGate from '@/components/AuthGate';
import { imageCreditCost } from '@/config/pricing';
import type { VideoJob } from '@/lib/types';
import { createSupabaseStorageClient } from '@/lib/supabase/browser';

const MAX_REFERENCES = 3;
const MAX_REFERENCE_BYTES = 10 * 1024 * 1024;

type Ratio = '9:16' | '16:9' | '1:1';

const RATIOS: Array<{ value: Ratio; label: string; hint: string }> = [
  { value: '1:1', label: '1:1', hint: 'Vuông' },
  { value: '9:16', label: '9:16', hint: 'Dọc' },
  { value: '16:9', label: '16:9', hint: 'Ngang' },
];

const MIN_PROMPT = 10;
const MAX_PROMPT = 1000;
const TERMINAL = ['done', 'failed', 'cancelled', 'refunded'];

const SUGGESTIONS = [
  'Chân dung nữ châu Á, ánh sáng studio mềm, nền xám trung tính, phong cách tạp chí',
  'Bộ đồ denim oversize trên phố Hà Nội buổi chiều, ánh vàng, phim nhựa',
  'Sản phẩm serum trên bệ đá đen, giọt nước, ánh sáng từ bên trái, tối giản',
];

export default function ImagePage() {
  return (
    <>
      <Navbar />
      <AuthGate
        next="/image"
        title="Tạo ảnh"
        description="Đăng nhập để tạo ảnh bằng FLUX 3 Klein."
      >
        <ImageGenerator />
      </AuthGate>
    </>
  );
}

function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  // Nhận prompt từ studio trang chủ (?prompt=...), chỉ đọc sau khi mount để tránh lệch hydrate
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('prompt');
    if (p) setPrompt(p.slice(0, MAX_PROMPT));
  }, []);
  const [aspect, setAspect] = useState<Ratio>('1:1');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [job, setJob] = useState<VideoJob | null>(null);
  const [history, setHistory] = useState<VideoJob[]>([]);
  const [referencePreviews, setReferencePreviews] = useState<string[]>([]);
  const [referenceFiles, setReferenceFiles] = useState<File[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cost = imageCreditCost();
  const trimmed = prompt.trim();
  const promptOk = trimmed.length >= MIN_PROMPT && trimmed.length <= MAX_PROMPT;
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
    pollRef.current = setInterval(tick, 3000);
  };

  useEffect(() => {
    void loadHistory();
    return () => stopPolling();
  }, []);

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    e.target.value = '';
    if (referenceFiles.length + files.length > MAX_REFERENCES) {
      setErrorMsg(`Bạn chỉ có thể tải lên tối đa ${MAX_REFERENCES} ảnh tham chiếu.`);
      return;
    }
    const newPreviews: string[] = [];
    const newFiles: File[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_REFERENCE_BYTES) {
        setErrorMsg(`Tệp "${file.name}" vượt quá kích thước 10MB.`);
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setErrorMsg(`Tệp "${file.name}" không đúng định dạng JPG/PNG/WebP.`);
        return;
      }
      newPreviews.push(URL.createObjectURL(file));
      newFiles.push(file);
    }
    setErrorMsg(null);
    setReferencePreviews((prev) => [...prev, ...newPreviews]);
    setReferenceFiles((prev) => [...prev, ...newFiles]);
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
      throw new Error('Không kết nối được máy chủ để tải ảnh lên.');
    }
    const prepData = await prep.json().catch(() => ({}));
    if (!prep.ok) throw new Error(prepData.error?.message || 'Không chuẩn bị được việc tải ảnh lên.');

    const supabase = createSupabaseStorageClient();
    const paths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const { path, token } = prepData.uploads[i];
      const { error } = await supabase.storage
        .from('reference-images')
        .uploadToSignedUrl(path, token, files[i], { contentType: files[i].type });
      if (error) throw new Error(`Tải ảnh "${files[i].name}" thất bại: ${error.message}`);
      paths.push(path);
    }
    return paths;
  };

  const submit = async () => {
    setErrorMsg(null);
    if (!promptOk) {
      setErrorMsg(`Mô tả ảnh cần từ ${MIN_PROMPT} đến ${MAX_PROMPT} ký tự.`);
      return;
    }
    setSubmitting(true);
    try {
      let referencePaths: string[];
      try {
        referencePaths = await uploadReferences(referenceFiles);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không tải được ảnh tham chiếu.');
        return;
      }
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'image',
          imageService: 'flux',
          prompt: trimmed,
          aspectRatio: aspect,
          referenceImages: referencePaths,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Không tạo được ảnh. Thử lại sau.');
        return;
      }
      setJob(data.job as VideoJob);
      poll(data.job.id);
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ khi gửi yêu cầu.');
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
              <Sparkles className="w-3.5 h-3.5 text-[#34D399]" /> FLUX 3 Klein
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">Tạo ảnh từ mô tả</h1>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Viết mô tả rõ ràng: chủ thể, ánh sáng, nền, phong cách. Tiếng Anh thường cho kết quả tốt hơn.
            </p>
          </div>

          {/* Phần miễn phí: đi tới trang tạo ảnh miễn phí riêng */}
          <Link
            href="/create/free/image"
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#34D399]/40 bg-[#34D399]/5 p-4 hover:border-[#34D399] transition-colors"
          >
            <div>
              <p className="text-sm font-bold text-[#F8FAFC]">Dùng thử miễn phí</p>
              <p className="mt-0.5 text-xs text-[#94A3B8]">Tạo 5 ảnh mỗi ngày, không tốn token. Cần xác nhận email.</p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#34D399] px-3 py-2 text-xs font-bold text-[#0A1020]">
              <Sparkles className="w-3.5 h-3.5" /> Tạo ảnh miễn phí
            </span>
          </Link>

          <div className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5 space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-[#94A3B8]">Mô tả ảnh</span>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={busy}
                maxLength={MAX_PROMPT}
                rows={6}
                placeholder="Ví dụ: studio portrait of a young woman in a cream tweed blazer, soft window light, neutral grey backdrop"
                className="mt-1.5 w-full resize-none rounded-xl bg-[#0A1020] border border-[#26324D] p-3 text-sm leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#34D399] focus:ring-2 focus:ring-[#34D399]/20 disabled:opacity-60"
              />
              <span className="mt-1 flex justify-between text-[11px] text-[#64748B]">
                <span>{trimmed.length < MIN_PROMPT ? `Tối thiểu ${MIN_PROMPT} ký tự` : 'Sẵn sàng'}</span>
                <span>{prompt.length}/{MAX_PROMPT}</span>
              </span>
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#94A3B8] flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#34D399]" /> Ảnh tham chiếu (tùy chọn)
                </span>
                <span className="text-[11px] text-[#64748B]">{referenceFiles.length} / {MAX_REFERENCES} ảnh</span>
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                FLUX sẽ bám theo ảnh này để giữ nhân vật, trang phục hoặc phong cách. JPG, PNG hoặc WebP, tối đa 10MB mỗi ảnh.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {referencePreviews.map((url, idx) => (
                  <div key={url} className="relative aspect-square overflow-hidden rounded-xl border border-[#26324D] bg-[#0A1020]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Ảnh tham chiếu ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeReference(idx)}
                      disabled={busy}
                      title="Xóa ảnh này"
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-[#F87171] disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {referenceFiles.length < MAX_REFERENCES && (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#26324D] bg-[#0A1020]/50 p-3 text-center hover:border-[#34D399] hover:bg-[#162238] transition-colors">
                    <Upload className="mb-1 h-5 w-5 text-[#94A3B8]" />
                    <span className="text-[11px] text-[#94A3B8]">Thêm ảnh</span>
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

            <div>
              <span className="text-xs font-medium text-[#94A3B8]">Gợi ý nhanh</span>
              <div className="mt-1.5 flex flex-col gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => setPrompt(s)}
                    className="text-left text-xs rounded-lg border border-[#26324D] px-3 py-2 text-[#CBD5E1] hover:border-[#34D399] hover:bg-[#162238] transition disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-[#94A3B8]">Tỉ lệ khung</span>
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
                    <span className="block text-[10px] opacity-70">{r.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#1E293B] pt-4">
              <span className="text-xs text-[#94A3B8]">Chi phí: <b className="text-[#FF9F1C]">{cost} token</b> / ảnh</span>
              <button
                type="button"
                onClick={submit}
                disabled={busy || !promptOk || finished}
                className="btn-primary btn-sm gap-2 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {submitting ? 'Đang gửi…' : 'Tạo ảnh'}
              </button>
            </div>

            {finished && (
              <p className="text-xs text-[#94A3B8]">Ảnh đã xong. Bấm &quot;Ảnh mới&quot; để làm mới trước khi tạo tiếp, tránh gửi trùng.</p>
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
              <h2 className="text-sm font-semibold">Kết quả</h2>
              {job && (
                <button type="button" onClick={() => { reset(); setPrompt(''); }} disabled={busy} className="flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-40">
                  <RotateCcw className="w-3.5 h-3.5" /> Ảnh mới
                </button>
              )}
            </div>

            <div className="mt-4 flex-1 grid place-items-center">
              {!job && (
                <div className="text-center text-[#64748B]">
                  <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-60" />
                  <p className="text-sm">Ảnh sẽ hiện ở đây sau khi tạo.</p>
                </div>
              )}

              {job && !imageUrl && job.status !== 'failed' && job.status !== 'refunded' && job.status !== 'cancelled' && (
                <div className="text-center space-y-3">
                  <Loader2 className="w-8 h-8 mx-auto animate-spin text-[#34D399]" />
                  <p className="text-sm text-[#CBD5E1]">
                    {job.status === 'running' ? 'FLUX đang vẽ ảnh…' : 'Đang chờ trong hàng đợi…'}
                  </p>
                  <p className="text-[11px] text-[#475569]">Mã tác vụ: {job.id}</p>
                </div>
              )}

              {imageUrl && (
                <div className="w-full space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl} alt={job?.prompt ?? 'Ảnh FLUX'} className="w-full max-h-[70vh] object-contain rounded-xl bg-[#0A1020]" />
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#94A3B8] line-clamp-2">{job?.prompt}</p>
                    <a href={imageUrl} download={`sonnestra_anh_${job?.id}.png`} className="shrink-0 flex items-center gap-1.5 rounded-full border border-[#26324D] px-3 py-1.5 text-xs hover:bg-[#1A2540]">
                      <Download className="w-3.5 h-3.5" /> Tải PNG
                    </a>
                  </div>
                </div>
              )}

              {job && (job.status === 'failed' || job.status === 'refunded' || job.status === 'cancelled') && (
                <div className="text-center space-y-2 max-w-sm">
                  <AlertTriangle className="w-8 h-8 mx-auto text-[#FBBF24]" />
                  <p className="text-sm text-[#FCD34D]">
                    {job.status === 'refunded' ? 'Tạo ảnh lỗi, token đã được hoàn.' : job.status === 'cancelled' ? 'Đã hủy tác vụ.' : 'Tạo ảnh lỗi.'}
                  </p>
                  {job.error && <p className="text-xs text-[#94A3B8]">{job.error}</p>}
                </div>
              )}
            </div>
          </div>

          {history.length > 0 && (
            <div className="rounded-2xl border border-[#26324D] bg-[#111A2D] p-5">
              <h2 className="text-sm font-semibold mb-3">Ảnh gần đây</h2>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {history.map((h) => (
                  <Link key={h.id} href={`/jobs/${h.id}`} className="group relative block aspect-square overflow-hidden rounded-lg border border-[#26324D] bg-[#0A1020] hover:border-[#34D399]">
                    {h.status === 'done' ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/videos/${h.id}`} alt={h.prompt} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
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
