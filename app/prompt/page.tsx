'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { promptCreditCost } from '@/config/pricing';
import { Sparkles, Copy, Check, Loader2, AlertCircle } from 'lucide-react';

type Target = 'video' | 'image' | 'general';

interface PromptJob {
  id: string;
  status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled' | 'refunded';
  result_text?: string | null;
  error?: string | null;
}

export default function PromptPage() {
  const [text, setText] = useState('');
  const [target, setTarget] = useState<Target>('video');
  const [seconds, setSeconds] = useState<5 | 10 | 15>(5);
  const [lang, setLang] = useState<'en' | 'keep'>('en');
  const [anchor, setAnchor] = useState('');
  const [locked, setLocked] = useState(false);
  const [ratio, setRatio] = useState<'16:9' | '9:16' | '1:1'>('9:16');
  const [extra, setExtra] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [job, setJob] = useState<PromptJob | null>(null);
  const [copied, setCopied] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const poll = (id: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || 'Không tải được kết quả');
        setJob(data.job);
        if (['done', 'failed', 'cancelled', 'refunded'].includes(data.job.status)) {
          if (pollRef.current) clearInterval(pollRef.current);
        }
      } catch (err) {
        if (pollRef.current) clearInterval(pollRef.current);
        setErrorMsg(err instanceof Error ? err.message : 'Lỗi kết nối');
      }
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setJob(null);
    if (text.trim().length < 10) {
      setErrorMsg('Ý tưởng phải có ít nhất 10 ký tự.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'prompt',
          prompt: text.trim(),
          promptOptions: {
            target,
            ...(target === 'video' ? { seconds } : {}),
            lang,
            ...(anchor.trim() ? { anchor: anchor.trim() } : {}),
            ...(target === 'video' && locked ? { camera: 'locked' } : {}),
            ...(target !== 'general' ? { ratio } : {}),
            ...(extra.trim() ? { extra: extra.trim() } : {}),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message || 'Không tạo được tác vụ.');
        return;
      }
      setJob({ id: data.job.id, status: 'queued' });
      poll(data.job.id);
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ.');
    } finally {
      setSubmitting(false);
    }
  };

  const copy = async () => {
    if (!job?.result_text) return;
    await navigator.clipboard.writeText(job.result_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const field = 'w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#FF9F1C]';
  const label = 'text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block mb-1.5';

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1220]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 md:py-12">
        <div className="mb-8">
          <span className="text-[11px] uppercase tracking-widest font-bold bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-0.5 rounded-full border border-[#FF9F1C]/30 inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Gemini
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] mt-2">Nâng cấp prompt</h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Viết ý tưởng ngắn, nhận lại prompt chi tiết để dán vào trang tạo video hoặc ảnh. Mỗi lượt tốn {promptCreditCost()} credit.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <label htmlFor="ptext" className={label}>Ý tưởng</label>
            <textarea id="ptext" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Ví dụ: một cô gái áo dài trắng đi qua chợ hoa Hà Nội buổi sáng" className={field} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={label}>Đầu ra</label>
              <select value={target} onChange={(e) => setTarget(e.target.value as Target)} className={field}>
                <option value="video">Video</option>
                <option value="image">Ảnh</option>
                <option value="general">Chung</option>
              </select>
            </div>
            {target === 'video' && (
              <div>
                <label className={label}>Thời lượng</label>
                <select value={seconds} onChange={(e) => setSeconds(Number(e.target.value) as 5 | 10 | 15)} className={field}>
                  <option value={5}>5 giây</option>
                  <option value={10}>10 giây</option>
                  <option value={15}>15 giây</option>
                </select>
              </div>
            )}
            {target !== 'general' && (
              <div>
                <label className={label}>Tỉ lệ khung</label>
                <select value={ratio} onChange={(e) => setRatio(e.target.value as '16:9' | '9:16' | '1:1')} className={field}>
                  <option value="9:16">9:16 (dọc)</option>
                  <option value="16:9">16:9 (ngang)</option>
                  <option value="1:1">1:1 (vuông)</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Ngôn ngữ prompt</label>
              <select value={lang} onChange={(e) => setLang(e.target.value as 'en' | 'keep')} className={field}>
                <option value="en">Tiếng Anh (khuyên dùng)</option>
                <option value="keep">Giữ ngôn ngữ của ý tưởng</option>
              </select>
            </div>
            {target === 'video' && (
              <label className="flex items-center gap-2 text-sm text-[#94A3B8] mt-6">
                <input type="checkbox" checked={locked} onChange={(e) => setLocked(e.target.checked)} />
                Camera khóa cố định
              </label>
            )}
          </div>

          {target !== 'general' && (
            <div>
              <label htmlFor="anchor" className={label}>Mô tả nhân vật cố định (tuỳ chọn)</label>
              <textarea id="anchor" rows={2} maxLength={300} value={anchor} onChange={(e) => setAnchor(e.target.value)}
                placeholder="Ví dụ: tall woman, long black hair with a red ribbon, white áo dài" className={field} />
            </div>
          )}

          <div>
            <label htmlFor="extra" className={label}>Chỉ dẫn thêm (tuỳ chọn)</label>
            <input id="extra" maxLength={500} value={extra} onChange={(e) => setExtra(e.target.value)} className={field} />
          </div>

          {errorMsg && (
            <div className="bg-[#F87171]/10 border border-[#F87171]/30 rounded-xl p-3.5 text-xs text-[#F87171] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{errorMsg}</span>
            </div>
          )}

          <button type="submit" disabled={submitting}
            className="w-full bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-40 text-[#0B1220] py-3 rounded-full font-bold text-sm transition-all">
            {submitting ? 'Đang gửi...' : `Nâng cấp prompt (${promptCreditCost()} credit)`}
          </button>
        </form>

        {job && (
          <section className="mt-8 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-4">
            {(job.status === 'queued' || job.status === 'running') && (
              <div className="flex items-center gap-3 text-sm text-[#94A3B8]">
                <Loader2 className="w-4 h-4 animate-spin text-[#FF9F1C]" />
                {job.status === 'queued' ? 'Đang xếp hàng...' : 'Gemini đang viết prompt...'}
              </div>
            )}
            {job.status === 'done' && job.result_text && (
              <>
                <p className="text-sm text-[#F8FAFC] whitespace-pre-wrap leading-relaxed">{job.result_text}</p>
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={copy}
                    className="bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] border border-[#26324D] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2">
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Đã chép' : 'Sao chép'}
                  </button>
                  <Link href={`/create?prompt=${encodeURIComponent(job.result_text)}`}
                    className="bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-4 py-2 rounded-xl text-xs font-bold">
                    Dùng để tạo video
                  </Link>
                </div>
              </>
            )}
            {(job.status === 'failed' || job.status === 'refunded' || job.status === 'cancelled') && (
              <p className="text-sm text-[#F87171]">
                Không nâng cấp được prompt{job.error ? `: ${job.error}` : '.'} {job.status !== 'cancelled' ? 'Credit đã được hoàn lại.' : ''}
              </p>
            )}
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
