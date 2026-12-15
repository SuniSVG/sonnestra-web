'use client';

import React, { useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { scriptCreditCost } from '@/config/pricing';
import { Clapperboard, Copy, Check, Loader2, AlertCircle } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

interface Shot { seconds: number; text: string; dialogue: string }
interface Part {
  n: number; title: string;
  scenes: Array<{ no: number; location: string; text: string }>;
  storyboard: { seconds: number; shots: Shot[]; pikaPrompt: string };
}
interface ScriptResult {
  bible: { title: string; logline: string; characters: Array<{ name: string; look: string; role: string }>; world: string; rules: string[] };
  outline: Array<{ n: number; title: string; beat: string }>;
  parts: Part[];
}
interface ScriptJob { id: string; status: string; result_text?: string | null; error?: string | null }

function CopyBtn({ text }: { text: string }) {
  const locale = useLocale();
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={async () => { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); }}
      className="bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] border border-[#26324D] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5">
      {ok ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {ok ? (pick(locale, { en: 'Copied', vi: 'Đã chép' })) : (pick(locale, { en: 'Copy Pika chain', vi: 'Sao chép chuỗi Pika' }))}
    </button>
  );
}

export default function ScriptPage() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const [idea, setIdea] = useState('');
  const [parts, setParts] = useState(3);
  const [secondsPerPart, setSecondsPerPart] = useState(10);
  const [aspect, setAspect] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [lang, setLang] = useState<'vi' | 'en'>('vi');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [job, setJob] = useState<ScriptJob | null>(null);
  const [result, setResult] = useState<ScriptResult | null>(null);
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
        if (data.job.status === 'done' && data.job.result_text) {
          setResult(JSON.parse(data.job.result_text));
        }
        if (['done', 'failed', 'cancelled', 'refunded'].includes(data.job.status) && pollRef.current) clearInterval(pollRef.current);
      } catch (err) {
        if (pollRef.current) clearInterval(pollRef.current);
        setErrorMsg(err instanceof Error ? err.message : v('Lỗi kết nối', 'Connection error'));
      }
    }, 3000);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null); setJob(null); setResult(null);
    if (idea.trim().length < 10) { setErrorMsg(v('Ý tưởng phải có ít nhất 10 ký tự.', 'The idea must be at least 10 characters.')); return; }
    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'script', prompt: idea.trim(), scriptOptions: { parts, aspect, lang, secondsPerPart } }),
      });
      const data = await res.json();
      if (!res.ok) { setErrorMsg(data.error?.message || v('Không tạo được kịch bản.', 'Could not create the script.')); return; }
      setJob({ id: data.job.id, status: 'queued' });
      poll(data.job.id);
      // Đã gửi: xóa ý tưởng để không vô tình gửi lại cùng một tác vụ
      setIdea('');
    } catch { setErrorMsg(v('Lỗi kết nối máy chủ.', 'Connection error with the server.')); }
    finally { setSubmitting(false); }
  };

  const field = 'w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FF9F1C]';
  const label = 'text-xs font-bold uppercase tracking-wider text-[#F8FAFC] block mb-1.5';

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1220]">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-8">
        <div>
          <span className="text-[11px] uppercase tracking-widest font-bold bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-0.5 rounded-full border border-[#FF9F1C]/30 inline-flex items-center gap-1">
            <Clapperboard className="w-3 h-3" /> {v('Kịch bản', 'Script')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] mt-2">{v('Viết kịch bản và storyboard', 'Write a script and storyboard')}</h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            {v(
              `Từ một ý tưởng: nhân vật và thế giới, dàn ý, từng phần, rồi storyboard theo shot. Chuỗi shot dán thẳng vào Pika. Mỗi lượt tốn ${scriptCreditCost()} credit.`,
              `From one idea: characters and world, outline, each part, then a shot-by-shot storyboard. Paste the shot chain straight into Pika. Each run costs ${scriptCreditCost()} credits.`
            )}
          </p>
        </div>

        <form onSubmit={submit} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <label htmlFor="idea" className={label}>{v('Ý tưởng', 'Idea')}</label>
            <textarea id="idea" rows={4} maxLength={1000} value={idea} onChange={(e) => setIdea(e.target.value)} className={field}
              placeholder={v('Ví dụ: một cáo nhỏ đi tìm mẹ trong rừng tuyết, gặp một con cú biết đường', 'For example: a little fox searches for its mother in a snowy forest and meets an owl who knows the way')} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className={label}>{v('Số phần', 'Number of parts')}</label>
              <select value={parts} onChange={(e) => setParts(Number(e.target.value))} className={field}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>{v('Giây mỗi phần', 'Seconds per part')}</label>
              <select value={secondsPerPart} onChange={(e) => setSecondsPerPart(Number(e.target.value))} className={field}>
                {[5, 10, 15, 20, 30].map((n) => <option key={n} value={n}>{n} {v('giây', 'seconds')}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>{v('Tỉ lệ', 'Aspect ratio')}</label>
              <select value={aspect} onChange={(e) => setAspect(e.target.value as '9:16' | '16:9' | '1:1')} className={field}>
                <option value="9:16">9:16</option><option value="16:9">16:9</option><option value="1:1">1:1</option>
              </select>
            </div>
            <div>
              <label className={label}>{v('Ngôn ngữ', 'Script language')}</label>
              <select value={lang} onChange={(e) => setLang(e.target.value as 'vi' | 'en')} className={field}>
                <option value="vi">Tiếng Việt</option><option value="en">English</option>
              </select>
            </div>
          </div>
          {errorMsg && (
            <div className="bg-[#F87171]/10 border border-[#F87171]/30 rounded-xl p-3.5 text-xs text-[#F87171] flex gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" /><span>{errorMsg}</span>
            </div>
          )}
          <button type="submit" disabled={submitting} className="w-full bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-40 text-[#0B1220] py-3 rounded-full font-bold text-sm">
            {submitting
              ? v('Đang gửi...', 'Sending...')
              : v(`Viết kịch bản (${scriptCreditCost()} credit)`, `Write script (${scriptCreditCost()} credits)`)}
          </button>
        </form>

        {job && !result && (job.status === 'queued' || job.status === 'running') && (
          <div className="flex items-center gap-3 text-sm text-[#94A3B8]">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF9F1C]" />
            {job.status === 'queued'
              ? v('Đang xếp hàng...', 'Waiting in queue...')
              : v('Đang viết kịch bản, có thể mất vài phút...', 'Writing the script, this may take a few minutes...')}
          </div>
        )}
        {job && (job.status === 'failed' || job.status === 'refunded') && (
          <p className="text-sm text-[#F87171]">
            {v('Không viết được kịch bản', 'The script could not be written')}{job.error ? `: ${job.error}` : '.'} {v('Credit đã được hoàn lại.', 'Credits have been refunded.')}
          </p>
        )}

        {result && (
          <section className="space-y-8">
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-3">
              <h2 className="text-xl font-extrabold text-[#F8FAFC]">{result.bible.title}</h2>
              <p className="text-sm text-[#94A3B8]">{result.bible.logline}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.bible.characters.map((c) => (
                  <div key={c.name} className="bg-[#0B1220] border border-[#26324D] rounded-xl p-3">
                    <div className="text-sm font-bold text-[#F8FAFC]">{c.name} <span className="text-xs text-[#94A3B8]">· {c.role}</span></div>
                    <div className="text-xs text-[#94A3B8] mt-1">{c.look}</div>
                  </div>
                ))}
              </div>
              {result.bible.world && <p className="text-xs text-[#94A3B8]"><span className="font-bold text-[#F8FAFC]">{v('Thế giới:', 'World:')}</span> {result.bible.world}</p>}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC]">{v('Dàn ý', 'Outline')}</h3>
              <ol className="list-decimal list-inside text-sm text-[#94A3B8] space-y-1">
                {result.outline.map((o) => <li key={o.n}><span className="text-[#F8FAFC] font-semibold">{o.title}:</span> {o.beat}</li>)}
              </ol>
            </div>

            {result.parts.map((p) => (
              <div key={p.n} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold text-[#F8FAFC]">{v('Phần', 'Part')} {p.n}: {p.title}</h3>
                  <CopyBtn text={p.storyboard.pikaPrompt} />
                </div>
                <div className="space-y-2">
                  {p.scenes.map((s) => (
                    <p key={s.no} className="text-sm text-[#94A3B8]"><span className="text-[#FF9F1C] font-semibold">{s.location || v(`Cảnh ${s.no}`, `Scene ${s.no}`)}:</span> {s.text}</p>
                  ))}
                </div>
                <div className="bg-[#0B1220] border border-[#26324D] rounded-xl p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#94A3B8] mb-2">Storyboard ({p.storyboard.seconds} {v('giây', 'seconds')})</div>
                  <ol className="space-y-1.5 text-xs text-[#F8FAFC]">
                    {p.storyboard.shots.map((s, i) => (
                      <li key={i}><span className="text-[#FF9F1C] font-mono">{s.seconds}s</span> {s.text}{s.dialogue ? <span className="text-[#94A3B8]"> — “{s.dialogue}”</span> : null}</li>
                    ))}
                  </ol>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
