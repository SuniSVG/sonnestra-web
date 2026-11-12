'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { REFERENCE_BUCKET } from '@/lib/validations/api';

type Item = { id: string; outfit: string | null; url: string | null; error: string | null };
type Status = 'idle' | 'uploading' | 'queued' | 'running' | 'done' | 'failed';

const MAX_LOOKS = 12;
const MAX_FACES = 3;
const MAX_BYTES = 10 * 1024 * 1024;
const MIMES = ['image/png', 'image/jpeg', 'image/webp'];

export default function LookbookPage() {
  const [outfitsText, setOutfitsText] = useState('');
  const [faces, setFaces] = useState<File[]>([]);
  const [aspect, setAspect] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [status, setStatus] = useState<Status>('idle');
  const [jobId, setJobId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const outfits = outfitsText.split('\n').map((s) => s.trim()).filter(Boolean);
  const busy = status === 'uploading' || status === 'queued' || status === 'running';

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const pickFaces = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list).slice(0, MAX_FACES);
    const bad = picked.find((f) => !MIMES.includes(f.type) || f.size > MAX_BYTES);
    if (bad) { setMessage('Chỉ nhận PNG, JPEG, WebP tối đa 10MB mỗi ảnh.'); return; }
    setMessage(null);
    setFaces(picked);
  };

  const poll = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      const res = await fetch(`/api/lookbooks/${id}`);
      const data = await res.json();
      if (!res.ok) return;
      setItems(data.items || []);
      if (data.status === 'done' || data.status === 'failed' || data.status === 'refunded') {
        setStatus(data.status === 'done' ? 'done' : 'failed');
        setMessage(data.status === 'failed' ? (data.error || 'Lookbook lỗi, credit đã được hoàn.') : null);
        if (pollRef.current) clearInterval(pollRef.current);
      } else {
        setStatus(data.status === 'running' ? 'running' : 'queued');
      }
    }, 4000);
  };

  const submit = async () => {
    setMessage(null);
    if (outfits.length < 1 || outfits.length > MAX_LOOKS) { setMessage(`Nhập từ 1 đến ${MAX_LOOKS} bộ đồ, mỗi dòng một bộ.`); return; }
    if (faces.length < 1) { setMessage('Tải ít nhất 1 ảnh khuôn mặt.'); return; }
    try {
      setStatus('uploading');
      setItems([]);
      const prep = await fetch('/api/uploads/reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: faces.map((f) => ({ mime: f.type, size: f.size })) }),
      });
      const prepData = await prep.json();
      if (!prep.ok) throw new Error(prepData?.error?.message || 'Không chuẩn bị được tải ảnh');

      const supabase = createSupabaseBrowserClient();
      const paths: string[] = [];
      for (let i = 0; i < faces.length; i++) {
        const { path, token } = prepData.uploads[i];
        const { error } = await supabase.storage.from(REFERENCE_BUCKET).uploadToSignedUrl(path, token, faces[i]);
        if (error) throw new Error('Tải ảnh lên thất bại. Thử lại.');
        paths.push(path);
      }

      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'image',
          prompt: `Lookbook ${outfits.length} bộ đồ`,
          aspectRatio: aspect,
          lookbook: { outfits, faces: paths, aspectRatio: aspect },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || 'Không tạo được lookbook');
      setJobId(data.job.id);
      setStatus('queued');
      poll(data.job.id);
    } catch (e) {
      setStatus('failed');
      setMessage(e instanceof Error ? e.message : 'Lỗi không xác định');
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-[#F8FAFC]">
      <h1 className="text-2xl sm:text-3xl font-bold">Lookbook thời trang</h1>
      <p className="text-[#94A3B8] mt-2 text-sm">
        Tải ảnh khuôn mặt, nhập mỗi dòng một bộ đồ (tiếng Anh càng cụ thể càng tốt). Hệ thống tạo bảng nhân vật rồi một ảnh cho mỗi bộ.
      </p>

      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <div className="space-y-5">
          <label className="block">
            <span className="text-sm font-semibold">Bộ đồ (mỗi dòng một bộ, tối đa {MAX_LOOKS})</span>
            <textarea
              className="mt-2 w-full min-h-[180px] rounded-lg bg-[#121B2E] border border-[#26324D] p-3 text-sm"
              placeholder={'cream tweed blazer with pearl buttons, A-line skirt, Mary Jane shoes\nblack cropped jacket, wide-leg silver denim, black boots'}
              value={outfitsText}
              onChange={(e) => setOutfitsText(e.target.value)}
              disabled={busy}
            />
            <span className="text-xs text-[#94A3B8]">{outfits.length} bộ</span>
          </label>

          <label className="block">
            <span className="text-sm font-semibold">Ảnh khuôn mặt (1–3 ảnh, ảnh rõ nhất đặt đầu)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="mt-2 block text-sm"
              onChange={(e) => pickFaces(e.target.files)}
              disabled={busy}
            />
            <span className="text-xs text-[#94A3B8]">{faces.length} ảnh đã chọn</span>
          </label>

          <label className="block">
            <span className="text-sm font-semibold">Tỉ lệ khung</span>
            <select
              className="mt-2 rounded-lg bg-[#121B2E] border border-[#26324D] p-2 text-sm"
              value={aspect}
              onChange={(e) => setAspect(e.target.value as typeof aspect)}
              disabled={busy}
            >
              <option value="9:16">9:16 (dọc)</option>
              <option value="1:1">1:1 (vuông)</option>
              <option value="16:9">16:9 (ngang)</option>
            </select>
          </label>

          <button
            onClick={submit}
            disabled={busy}
            className="btn-primary disabled:opacity-50"
          >
            {status === 'uploading' ? 'Đang tải ảnh…' : busy ? 'Đang tạo…' : 'Tạo lookbook'}
          </button>

          {message && <p className="text-sm text-[#FF9F1C]">{message}</p>}
          {jobId && <p className="text-xs text-[#94A3B8]">Mã tác vụ: {jobId} · Trạng thái: {status}</p>}
        </div>

        <div>
          {items.length === 0 && status !== 'done' && (
            <p className="text-sm text-[#94A3B8]">Kết quả sẽ hiện ở đây khi hoàn tất.</p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {items.map((it) => (
              <figure key={it.id} className="bg-[#121B2E] border border-[#26324D] rounded-lg overflow-hidden">
                {it.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.url} alt={it.outfit ?? 'Bảng nhân vật'} className="w-full h-auto" loading="lazy" />
                ) : (
                  <div className="p-3 text-xs text-red-300 min-h-[120px]">Lỗi: {it.error ?? 'không rõ'}</div>
                )}
                <figcaption className="p-2 text-xs text-[#94A3B8]">
                  {it.id === 'sheet' ? 'Bảng nhân vật' : it.outfit}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
