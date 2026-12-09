'use client';

import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { AlertCircle, ArrowUp, Brain, ChevronDown, MessageSquare, Square, Trash2 } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';

/** Thống kê token và thời gian do máy chủ trả về sau khi sinh xong. */
interface Usage {
  model?: string;
  /** null khi nguồn (Hugging Face Space) không trả số token. */
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  ttft_s: number | null;
  total_s: number | null;
  tok_per_s: number | null;
}

interface UserTurn {
  id: string;
  role: 'user';
  text: string;
}

interface AssistantTurn {
  id: string;
  role: 'assistant';
  reasoning: string;
  content: string;
  usage: Usage | null;
  error: string | null;
  pending: boolean;
  stopped: boolean;
}

type Turn = UserTurn | AssistantTurn;

interface SessionTotals {
  input: number;
  output: number;
  total: number;
}

const EMPTY_SESSION: SessionTotals = { input: 0, output: 0, total: 0 };

/** Tách phần <think>…</think> nằm trong nội dung (trường hợp nhà cung cấp không tách sẵn). */
function splitThink(raw: string): { thinking: string; answer: string } {
  const s = raw.replace(/^\s*<think>/, '');
  const i = s.indexOf('</think>');
  if (i === -1) return { thinking: '', answer: s };
  return { thinking: s.slice(0, i), answer: s.slice(i + '</think>'.length) };
}

/** Phần trả lời cuối cùng của một lượt, dùng cho cả hiển thị lẫn lịch sử gửi đi. */
function finalAnswer(turn: AssistantTurn): string {
  if (turn.reasoning) return turn.content.trim();
  return splitThink(turn.content).answer.trim();
}

function fmt(n: number | undefined | null): string {
  return typeof n === 'number' ? n.toLocaleString() : '—';
}

export default function ChatStudio() {
  const locale = useLocale();
  const en = locale === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [models, setModels] = useState<string[]>([]);
  const [model, setModel] = useState<string>('');
  const [modelsError, setModelsError] = useState(false);
  const [thinking, setThinking] = useState(true);
  const [temperature, setTemperature] = useState(1.0);
  const [topP, setTopP] = useState(0.95);
  const [showSettings, setShowSettings] = useState(false);
  const [sending, setSending] = useState(false);
  const [session, setSession] = useState<SessionTotals>(EMPTY_SESSION);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/chat', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { models?: string[]; default_model?: string }) => {
        if (!alive) return;
        const list = d.models?.length ? d.models : [];
        setModels(list);
        setModel(d.default_model || list[0] || '');
      })
      .catch(() => {
        if (alive) setModelsError(true);
      });
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, []);

  // Cuộn xuống cuối khi có nội dung mới
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [turns]);

  const patchAssistant = (id: string, patch: (t: AssistantTurn) => AssistantTurn) => {
    setTurns((prev) => prev.map((t) => (t.id === id && t.role === 'assistant' ? patch(t) : t)));
  };

  const canSend = !sending && input.trim().length > 0 && !!model;

  // Lịch sử gửi đi: chỉ các lượt đã hoàn tất, không có lỗi và không bị dừng giữa chừng
  const buildHistory = (list: Turn[]): [string, string][] => {
    const pairs: [string, string][] = [];
    for (let i = 0; i < list.length - 1; i++) {
      const u = list[i];
      const a = list[i + 1];
      if (u.role === 'user' && a.role === 'assistant' && !a.error && !a.stopped && !a.pending) {
        const answer = finalAnswer(a);
        if (answer) pairs.push([u.text, answer]);
      }
    }
    return pairs;
  };

  const send = async () => {
    const text = input.trim();
    if (!text || sending || !model) return;

    const history = buildHistory(turns);
    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    setTurns((prev) => [
      ...prev,
      { id: userId, role: 'user', text },
      {
        id: assistantId,
        role: 'assistant',
        reasoning: '',
        content: '',
        usage: null,
        error: null,
        pending: true,
        stopped: false,
      },
    ]);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setSending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history, thinking, temperature, top_p: topP, model }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(j?.error?.message || v(`Lỗi HTTP ${res.status}`, `HTTP error ${res.status}`));
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let reasoning = '';
      let content = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const ev of events) {
          const line = ev.split('\n').find((l) => l.startsWith('data:'));
          if (!line) continue;
          const data = line.slice(5).trim();
          if (!data || data === '[DONE]') continue;

          const msg = JSON.parse(data) as {
            reasoning?: string;
            content?: string;
            usage?: Usage;
            error?: string;
          };

          if (msg.error) {
            patchAssistant(assistantId, (t) => ({ ...t, error: msg.error ?? null }));
          }
          if (msg.reasoning) {
            reasoning += msg.reasoning;
          }
          if (msg.content) {
            content += msg.content;
          }
          if (msg.reasoning || msg.content) {
            const r = reasoning;
            const c = content;
            patchAssistant(assistantId, (t) => ({ ...t, reasoning: r, content: c }));
          }
          if (msg.usage) {
            const u = msg.usage;
            patchAssistant(assistantId, (t) => ({ ...t, usage: u }));
            // Chỉ cộng vào tổng phiên khi nguồn thực sự báo số token
            if (typeof u.total_tokens === 'number') {
              setSession((s) => ({
                input: s.input + (u.prompt_tokens ?? 0),
                output: s.output + (u.completion_tokens ?? 0),
                total: s.total + (u.total_tokens ?? 0),
              }));
            }
          }
        }
      }

      patchAssistant(assistantId, (t) => ({ ...t, pending: false }));
    } catch (err) {
      const aborted = (err as { name?: string })?.name === 'AbortError';
      if (aborted) {
        patchAssistant(assistantId, (t) => ({ ...t, pending: false, stopped: true }));
      } else {
        const message = err instanceof Error ? err.message : v('Có lỗi xảy ra. Vui lòng thử lại.', 'Something went wrong. Please try again.');
        patchAssistant(assistantId, (t) => ({ ...t, pending: false, error: message }));
      }
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  };

  const stop = () => abortRef.current?.abort();

  const clearAll = () => {
    abortRef.current?.abort();
    setTurns([]);
    setSession(EMPTY_SESSION);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };

  const empty = turns.length === 0;

  const greeting = v('Xin chào! Tôi có thể giúp gì cho bạn hôm nay?', 'Hello! How can I help you today?');

  return (
    <div className="flex h-[calc(100vh-3.5rem)] min-h-[480px] flex-col bg-[#0A0F1A] text-[#F8FAFC]">
      {/* Thanh công cụ */}
      <div className="shrink-0 border-b border-[#1E293B] px-4 py-3">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
          <h1 className="mr-auto flex items-center gap-2 text-base font-bold">
            <MessageSquare className="h-5 w-5 text-[#34D399]" />
            Chat
          </h1>

          <select
            aria-label={v('Chọn mô hình', 'Choose model')}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={sending || models.length === 0}
            className="max-w-[220px] rounded-lg border border-[#26324D] bg-[#121B2E] px-2.5 py-1.5 text-xs text-[#E2E8F0] outline-none focus:border-[#34D399]/50 disabled:opacity-50"
          >
            {models.length === 0 && (
              <option value="">{modelsError ? v('Không tải được mô hình', 'Models unavailable') : v('Đang tải...', 'Loading...')}</option>
            )}
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setThinking((x) => !x)}
            aria-pressed={thinking}
            title={thinking ? v('Đang bật suy nghĩ', 'Thinking is on') : v('Đang tắt suy nghĩ', 'Thinking is off')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
              thinking
                ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#6EE7B7]'
                : 'border-[#26324D] bg-[#121B2E] text-[#94A3B8]'
            }`}
          >
            <Brain className="h-3.5 w-3.5" />
            {thinking ? 'Thinking' : 'No-think'}
          </button>

          <button
            type="button"
            onClick={() => setShowSettings((x) => !x)}
            aria-expanded={showSettings}
            className="btn-secondary btn-sm"
          >
            {v('Cài đặt', 'Settings')}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showSettings ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={clearAll}
            disabled={empty && session.total === 0}
            className="btn-secondary btn-sm disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {v('Xóa', 'Clear')}
          </button>
        </div>

        {showSettings && (
          <div className="mx-auto mt-3 grid max-w-3xl grid-cols-1 gap-4 rounded-xl border border-[#1E293B] bg-[#0B1220] p-4 sm:grid-cols-2">
            <label className="space-y-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              <span className="flex justify-between">
                Temperature <span className="font-mono normal-case text-[#CBD5E1]">{temperature.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-[#34D399]"
              />
            </label>
            <label className="space-y-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              <span className="flex justify-between">
                Top-p <span className="font-mono normal-case text-[#CBD5E1]">{topP.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={topP}
                onChange={(e) => setTopP(parseFloat(e.target.value))}
                className="w-full accent-[#34D399]"
              />
            </label>
            <div className="sm:col-span-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                {v('Token đã dùng trong phiên', 'Tokens used this session')}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                <Stat label={v('Vào', 'Input')} value={fmt(session.input)} />
                <Stat label={v('Ra', 'Output')} value={fmt(session.output)} />
                <Stat label="Total" value={fmt(session.total)} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Hội thoại */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {empty && (
            <div className="flex items-start gap-3">
              <div className="glass max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-3 text-[15px] leading-relaxed text-[#CBD5E1]">
                {greeting}
              </div>
            </div>
          )}

          {turns.map((t) =>
            t.role === 'user' ? (
              <div key={t.id} className="flex justify-end">
                <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-gradient-to-br from-[#34D399]/90 to-[#10B981]/90 px-4 py-3 text-[15px] leading-relaxed text-[#04110B] shadow-lg shadow-black/30">
                  {t.text}
                </div>
              </div>
            ) : (
              <AssistantMessage key={t.id} turn={t} locale={locale} />
            )
          )}
        </div>
      </div>

      {/* Ô nhập */}
      <div className="shrink-0 border-t border-[#1E293B] bg-[#0A0F1A] px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-[#26324D] bg-[#0B1220] p-2 focus-within:border-[#34D399]/50">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
            }}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={8000}
            placeholder={v('Nhập tin nhắn...', 'Type a message...')}
            className="max-h-[200px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-relaxed text-[#F8FAFC] placeholder-[#64748B] outline-none"
          />
          {sending ? (
            <button
              type="button"
              onClick={stop}
              aria-label={v('Dừng', 'Stop')}
              className="mb-0.5 mr-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1A2540] text-[#F8FAFC] hover:bg-[#243457]"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void send()}
              disabled={!canSend}
              aria-label={v('Gửi', 'Send')}
              className="mb-0.5 mr-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF9F1C] text-[#0B1220] shadow-lg shadow-[#FF9F1C]/20 transition-colors hover:bg-[#FFB347] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          )}
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-[#64748B]">
          {v('Enter để gửi, Shift + Enter để xuống dòng.', 'Enter to send, Shift + Enter for a new line.')}
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#1E293B] bg-[#121B2E] px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-widest text-[#64748B]">{label}</div>
      <div className="mt-0.5 font-mono text-sm font-semibold text-[#F8FAFC]">{value}</div>
    </div>
  );
}

function AssistantMessage({ turn, locale }: { turn: AssistantTurn; locale: string }) {
  const en = locale === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const inline = turn.reasoning ? null : splitThink(turn.content);
  const thinkingText = turn.reasoning || inline?.thinking || '';
  const answerText = turn.reasoning ? turn.content : inline?.answer ?? '';

  return (
    <div className="flex items-start gap-3">
      <div className="glass max-w-[90%] min-w-0 flex-1 rounded-2xl rounded-tl-sm px-4 py-3 text-[15px] leading-relaxed text-[#E2E8F0]">
        {thinkingText && (
          <details className="mb-3 rounded-lg border border-[#1E293B] bg-[#0B1220]/70 px-3 py-2" open={turn.pending && !answerText}>
            <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              <Brain className="h-3.5 w-3.5" />
              {v('Quá trình suy nghĩ', 'Reasoning')}
            </summary>
            <div className="chat-md mt-2 text-[13px] italic text-[#94A3B8]">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                {thinkingText.trim()}
              </ReactMarkdown>
            </div>
          </details>
        )}

        {answerText.trim() ? (
          <div className="chat-md">
            <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
              {answerText.trim()}
            </ReactMarkdown>
          </div>
        ) : turn.pending && !turn.error ? (
          <div className="flex gap-1.5 py-1" aria-label={v('Đang trả lời', 'Responding')}>
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#34D399]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#34D399] [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#34D399] [animation-delay:300ms]" />
          </div>
        ) : null}

        {turn.stopped && <p className="mt-2 text-xs italic text-[#64748B]">{v('Đã dừng.', 'Stopped.')}</p>}

        {turn.error && (
          <div role="alert" className="mt-2 flex items-start gap-2 text-sm text-[#FCA5A5]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{turn.error}</span>
          </div>
        )}

        {turn.usage && <UsageLine usage={turn.usage} locale={locale} />}
      </div>
    </div>
  );
}

function UsageLine({ usage, locale }: { usage: Usage; locale: string }) {
  const en = locale === 'en';
  const parts: string[] = [];
  if (typeof usage.total_tokens === 'number') {
    parts.push(`${en ? 'in' : 'vào'} ${fmt(usage.prompt_tokens)}`);
    parts.push(`${en ? 'out' : 'ra'} ${fmt(usage.completion_tokens)}`);
    parts.push(`total ${fmt(usage.total_tokens)}`);
  } else {
    parts.push(en ? 'tokens: not reported by source' : 'token: nguồn không báo');
  }
  if (usage.tok_per_s != null) parts.push(`${usage.tok_per_s} tok/s`);
  if (usage.ttft_s != null) parts.push(`TTFT ${usage.ttft_s}s`);
  if (usage.total_s != null) parts.push(`${usage.total_s}s`);

  return (
    <div
      className="mt-3 border-t border-dashed border-[#26324D] pt-2 font-mono text-[11px] text-[#64748B] tabular-nums"
      title={usage.model}
    >
      {parts.join(' · ')}
    </div>
  );
}
