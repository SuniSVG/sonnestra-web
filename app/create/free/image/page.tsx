'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthGate from '@/components/AuthGate';
import CreateModeSwitch from '@/components/CreateModeSwitch';
import { FREE_IMAGE } from '@/config/free-image';
import { generateFreeImage } from '@/lib/free-image/generate';
import { AlertCircle, ArrowLeft, Download, Image as ImageIcon, Sparkles } from 'lucide-react';

interface Quota {
  used: number;
  limit: number;
  remaining: number;
}

function FreeImageContent() {
  const [quota, setQuota] = useState<Quota | null>(null);
  const [prompt, setPrompt] = useState('');
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const loadQuota = useCallback(async () => {
    try {
      const res = await fetch('/api/free-image', { cache: 'no-store' });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.quota) setQuota(body.quota);
    } catch {
      // Không chặn trang nếu chưa tải được số lượt; máy chủ vẫn kiểm tra khi bấm tạo.
    }
  }, []);

  useEffect(() => {
    loadQuota();
  }, [loadQuota]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running) return;

    const text = prompt.trim();
    if (!text) {
      setError('Vui lòng nhập mô tả cho ảnh.');
      return;
    }

    setRunning(true);
    setError(null);
    setImageUrl(null);
    setStatus('Đang xác nhận lượt miễn phí...');

    try {
      // Máy chủ ghi nhận lượt trước. Nếu hết lượt, trình duyệt không gọi Space.
      const res = await fetch('/api/free-image', { method: 'POST' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.error?.message || 'Không thể bắt đầu tạo ảnh.');
      }
      setQuota(body.quota);

      const url = await generateFreeImage(text, setStatus);
      setImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.');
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
      <Link href="/image" className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F8FAFC]">
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại tạo ảnh</span>
      </Link>

      <CreateModeSwitch active="image" />

      <h1 className="mt-6 text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">Tạo ảnh miễn phí</h1>
      <p className="mt-2 text-sm text-[#94A3B8]">
        Mỗi tài khoản được tạo {FREE_IMAGE.userDailyLimit} ảnh mỗi ngày. Lượt mới được cấp lúc 00:00 giờ Việt Nam.
      </p>

      <div className="mt-6 rounded-2xl border border-[#FF9F1C]/30 bg-[#FF9F1C]/5 p-4 space-y-2 text-sm text-[#F8FAFC]/90 leading-relaxed">
        {FREE_IMAGE.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>

      {quota && (
        <p className="mt-4 text-sm font-semibold text-[#FF9F1C]">
          Hôm nay còn {quota.remaining}/{quota.limit} lượt ảnh
        </p>
      )}

      <form onSubmit={handleGenerate} className="mt-6 space-y-5">
        <div>
          <label htmlFor="free-image-prompt" className="block text-sm font-semibold mb-2">
            Mô tả ảnh
          </label>
          <textarea
            id="free-image-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value.slice(0, FREE_IMAGE.promptMax))}
            rows={4}
            placeholder="Ví dụ: Một cô gái mặc áo dài trắng bên hồ sen lúc bình minh, ánh sáng dịu nhẹ"
            className="w-full rounded-xl bg-[#111B2E] border border-white/10 p-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#FF9F1C]"
            disabled={running}
          />
          <p className="mt-1 text-right text-xs text-[#64748B]">
            {prompt.length}/{FREE_IMAGE.promptMax}
          </p>
        </div>

        <button type="submit" disabled={!canSubmit} className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed">
          <Sparkles className="w-4 h-4" />
          <span>
            {running ? 'Đang tạo ảnh...' : noQuota ? 'Đã hết lượt hôm nay' : 'Tạo ảnh miễn phí'}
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

      {imageUrl && (
        <div className="mt-8 glass rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
            <ImageIcon className="w-4 h-4 text-[#FF9F1C]" />
            <span>Ảnh của bạn</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt={prompt} className="w-full rounded-xl bg-black" />
          <a href={imageUrl} target="_blank" rel="noopener noreferrer" download className="mt-3 inline-flex items-center gap-2 text-sm text-[#FF9F1C] hover:underline">
            <Download className="w-4 h-4" />
            <span>Tải ảnh về</span>
          </a>
        </div>
      )}
    </div>
  );
}

export default function FreeImagePage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <AuthGate
          next="/create/free/image"
          title="Đăng nhập để tạo ảnh miễn phí"
          description="Bản miễn phí dành cho tài khoản đã đăng ký và xác nhận email. Đăng nhập hoặc tạo tài khoản để bắt đầu."
        >
          <FreeImageContent />
        </AuthGate>
      </main>
      <Footer />
    </div>
  );
}
