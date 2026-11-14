'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { promptCreditCost } from '@/config/pricing';
import { Sparkles, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';

type Target = 'video' | 'image' | 'general';

interface PromptJob {
  id: string;
  status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled' | 'refunded';
  result_text?: string | null;
  error?: string | null;
}

export default function PromptPage() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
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
        if (!res.ok) throw new Error(data.error?.message || v('Không tải được kết quả', 'Could not load the result'));
        setJob(data.job);
        if (['done', 'failed', 'cancelled', 'refunded'].includes(data.job.status)) {
          if (pollRef.current) clearInterval(pollRef.current);
        }
      } catch (err) {
        if (pollRef.current) clearInterval(pollRef.current);
        setErrorMsg(err instanceof Error ? err.message : v('Lỗi kết nối', 'Connection error'));
      }
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setJob(null);
    if (text.trim().length < 10) {
      setErrorMsg(v('Ý tưởng phải có ít nhất 10 ký tự.', 'The idea must be at least 10 characters.'));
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
        setErrorMsg(data.error?.message || v('Không tạo được tác vụ.', 'Could not create the job.'));
        return;
      }
      setJob({ id: data.job.id, status: 'queued' });
      poll(data.job.id);
    } catch {
      setErrorMsg(v('Lỗi kết nối máy chủ.', 'Connection error with the server.'));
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
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] mt-2">{v('Nâng cấp prompt', 'Upgrade a prompt')}</h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            {v(
              `Viết ý tưởng ngắn, nhận lại prompt chi tiết để dán vào trang tạo video hoặc ảnh. Mỗi lượt tốn ${promptCreditCost()} credit.`,
              `Write a short idea and get back a detailed prompt to paste into the video or image page. Each run costs ${promptCreditCost()} credits.`
            )}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <label htmlFor="ptext" className={label}>{v('Ý tưởng', 'Idea')}</label>
            <textarea id="ptext" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={v('Ví dụ: một cô gái áo dài trắng đi qua chợ hoa Hà Nội buổi sáng', 'For example: a young woman in a white ao dai walking through a Hanoi flower market in the morning')} className={field} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={label}>{v('Đầu ra', 'Output')}</label>
              <select value={target} onChange={(e) => setTarget(e.target.value as Target)} className={field}>
                <option value="video">Video</option>
                <option value="image">{v('Ảnh', 'Image')}</option>
                <option value="general">{v('Chung', 'General')}</option>
              </select>
            </div>
            {target === 'video' && (
              <div>
                <label className={label}>{v('Thời lượng', 'Duration')}</label>
                <select value={seconds} onChange={(e) => setSeconds(Number(e.target.value) as 5 | 10 | 15)} className={field}>
                  <option value={5}>5 {v('giây', 'seconds')}</option>
                  <option value={10}>10 {v('giây', 'seconds')}</option>
                  <option value={15}>15 {v('giây', 'seconds')}</option>
                </select>
              </div>
            )}
            {target !== 'general' && (
              <div>
                <label className={label}>{v('Tỉ lệ khung', 'Aspect ratio')}</label>
                <select value={ratio} onChange={(e) => setRatio(e.target.value as '16:9' | '9:16' | '1:1')} className={field}>
                  <option value="9:16">9:16 ({v('dọc', 'portrait')})</option>
                  <option value="16:9">16:9 ({v('ngang', 'landscape')})</option>
                  <option value="1:1">1:1 ({v('vuông', 'square')})</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>{v('Ngôn ngữ prompt', 'Prompt language')}</label>
              <select value={lang} onChange={(e) => setLang(e.target.value as 'en' | 'keep')} className={field}>
                <option value="en">{v('Tiếng Anh (khuyên dùng)', 'English (recommended)')}</option>
                <option value="keep">{v('Giữ ngôn ngữ của ý tưởng', 'Keep the idea’s language')}</option>
              </select>
            </div>
            {target === 'video' && (
              <label className="flex items-center gap-2 text-sm text-[#94A3B8] mt-6">
                <input type="checkbox" checked={locked} onChange={(e) => setLocked(e.target.checked)} />
                {v('Camera khóa cố định', 'Locked camera')}
              </label>
            )}
          </div>

          {target !== 'general' && (
            <div>
              <label htmlFor="anchor" className={label}>{v('Mô tả nhân vật cố định (tuỳ chọn)', 'Fixed character description (optional)')}</label>
              <textarea id="anchor" rows={2} maxLength={300} value={anchor} onChange={(e) => setAnchor(e.target.value)}
                placeholder={v('Ví dụ: tall woman, long black hair with a red ribbon, white áo dài', 'For example: tall woman, long black hair with a red ribbon, white ao dai')} className={field} />
            </div>
          )}

          <div>
            <label htmlFor="extra" className={label}>{v('Chỉ dẫn thêm (tuỳ chọn)', 'Extra instructions (optional)')}</label>
            <input id="extra" maxLength={500} value={extra} onChange={(e) => setExtra(e.target.value)} className={field} />
          </div>

          {errorMsg && (
            <div className="bg-[#F87171]/10 border border-[#F87171]/30 rounded-xl p-3.5 text-xs text-[#F87171] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{errorMsg}</span>
            </div>
          )}

          <button type="submit" disabled={submitting}
            className="w-full bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-40 text-[#0B1220] py-3 rounded-full font-bold text-sm transition-all">
            {submitting
              ? v('Đang gửi...', 'Sending...')
              : v(`Nâng cấp prompt (${promptCreditCost()} credit)`, `Upgrade prompt (${promptCreditCost()} credits)`)}
          </button>
        </form>

        {job && (
          <section className="mt-8 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-4">
            {(job.status === 'queued' || job.status === 'running') && (
              <div className="flex items-center gap-3 text-sm text-[#94A3B8]">
                <Loader2 className="w-4 h-4 animate-spin text-[#FF9F1C]" />
                {job.status === 'queued' ? v('Đang xếp hàng...', 'Waiting in queue...') : v('Gemini đang viết prompt...', 'Gemini is writing the prompt...')}
              </div>
            )}
            {job.status === 'done' && job.result_text && (
              <>
                <p className="text-sm text-[#F8FAFC] whitespace-pre-wrap leading-relaxed">{job.result_text}</p>
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={copy}
                    className="bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] border border-[#26324D] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2">
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? v('Đã chép', 'Copied') : v('Sao chép', 'Copy')}
                  </button>
                  <Link href={`/create?prompt=${encodeURIComponent(job.result_text)}`}
                    className="bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-4 py-2 rounded-xl text-xs font-bold">
                    {v('Dùng để tạo video', 'Use to create a video')}
                  </Link>
                </div>
              </>
            )}
            {(job.status === 'failed' || job.status === 'refunded' || job.status === 'cancelled') && (
              <p className="text-sm text-[#F87171]">
                {v('Không nâng cấp được prompt', 'The prompt could not be upgraded')}{job.error ? `: ${job.error}` : '.'} {job.status !== 'cancelled' ? v('Credit đã được hoàn lại.', 'Credits have been refunded.') : ''}
              </p>
            )}
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
