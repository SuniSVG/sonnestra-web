'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ReasoningBody, SafeMarkdown } from './SafeMarkdown';
import 'katex/dist/katex.min.css';
import {
  AlertCircle,
  ArrowUp,
  Brain,
  Check,
  ChevronDown,
  Copy,
  LogIn,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { estimateTokens } from '@/lib/chat/tokenCounter';
import { DEFAULT_SYSTEM_PROMPT, MAX_SYSTEM_PROMPT_CHARS, effectiveSystemPrompt } from '@/lib/chat/settings-core';

/** Số liệu token và thời gian máy chủ đo được sau mỗi lượt. Token là ước tính. */
interface Usage {
  prompt_tokens: number | null;
  completion_tokens: number | null;
  reasoning_tokens?: number | null;
  answer_tokens?: number | null;
  total_tokens: number | null;
  ttft_s: number | null;
  total_s: number | null;
  tok_per_s: number | null;
  /** estimate: ước tính bằng bộ đếm trong dự án. api: do nhà cung cấp trả về. */
  measured?: 'estimate' | 'api';
}

/** Cấu hình đã lưu trên máy chủ (Supabase), áp dụng cho mọi lượt chat của người dùng. */
interface SavedSettings {
  system_prompt: string;
  temperature: number;
  top_p: number;
  thinking: boolean;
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
const MAX_INPUT_CHARS = 8000;

/** Tách phần <think>…</think> nằm trong nội dung (khi nguồn không tách sẵn). */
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

function fmt(n: number | null | undefined): string {
  return typeof n === 'number' ? n.toLocaleString() : '—';
}

export default function ChatStudio() {
  const locale = useLocale();
  const en = locale === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(true);
  const [temperature, setTemperature] = useState(1.0);
  const [topP, setTopP] = useState(0.95);
  const [showSettings, setShowSettings] = useState(false);
  const [sending, setSending] = useState(false);
  const [session, setSession] = useState<SessionTotals>(EMPTY_SESSION);
  const [authRequired, setAuthRequired] = useState(false);
  const [checked, setChecked] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Kiểm tra đăng nhập: API trả 401 khi chưa đăng nhập
  useEffect(() => {
    let alive = true;
    fetch('/api/chat', { cache: 'no-store' })
      .then((r) => {
        if (alive) setAuthRequired(r.status === 401);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setChecked(true);
      });
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, []);

  // Tải cấu hình đã lưu (chỉ dẫn hệ thống, tham số) của người dùng
  useEffect(() => {
    if (!checked || authRequired) return;
    let alive = true;
    fetch('/api/chat/settings', { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<{ settings?: SavedSettings }>) : null))
      .then((j) => {
        if (!alive || !j?.settings) return;
        setSystemPrompt(j.settings.system_prompt);
        setTemperature(j.settings.temperature);
        setTopP(j.settings.top_p);
        setThinking(j.settings.thinking);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setSettingsLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [checked, authRequired]);

  // Cuộn xuống khi có nội dung mới
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'auto' });
  }, [turns]);

  // Tự co giãn ô nhập theo nội dung
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

  const patchAssistant = (id: string, patch: (t: AssistantTurn) => AssistantTurn) => {
    setTurns((prev) => prev.map((t) => (t.id === id && t.role === 'assistant' ? patch(t) : t)));
  };

  /** Lịch sử gửi đi: chỉ các lượt đã hoàn tất, không lỗi, không bị dừng giữa chừng. */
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

  /** Số lần tự tiếp tục tối đa khi câu trả lời bị cắt vì hết token. */
  const MAX_AUTO_CONTINUE = 3;
  /** Lượt tiếp tục là tin nhắn ẩn: không hiển thị trong khung chat. */
  const CONTINUE_PROMPT = 'Continue.';

  /** Gửi một yêu cầu và ghi tiếp vào đúng khung trả lời. Trả về nội dung tích lũy và cờ bị cắt. */
  const streamTurn = async (
    message: string,
    history: [string, string][],
    assistantId: string,
    controller: AbortController,
    seed: { reasoning: string; content: string }
  ): Promise<{ reasoning: string; content: string; truncated: boolean }> => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history, thinking, temperature, top_p: topP }),
      signal: controller.signal,
    });

    if (res.status === 401) {
      setAuthRequired(true);
      throw new Error(v('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'Your session has expired. Please sign in again.'));
    }
    if (!res.ok || !res.body) {
      const j = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new Error(j?.error?.message || v(`Lỗi HTTP ${res.status}`, `HTTP error ${res.status}`));
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let reasoning = seed.reasoning;
    let content = seed.content;
    let truncated = false;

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
          truncated?: boolean;
        };

        if (msg.truncated) truncated = true;
        if (msg.error) patchAssistant(assistantId, (t) => ({ ...t, error: msg.error ?? null }));
        if (msg.reasoning) reasoning += msg.reasoning;
        if (msg.content) content += msg.content;
        if (msg.reasoning || msg.content) {
          const r = reasoning;
          const c = content;
          patchAssistant(assistantId, (t) => ({ ...t, reasoning: r, content: c }));
        }
        if (msg.usage) {
          const u = msg.usage;
          patchAssistant(assistantId, (t) => ({ ...t, usage: u }));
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

    return { reasoning, content, truncated };
  };

  const send = async (rawText: string, base: Turn[] = turns) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const history = buildHistory(base);
    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();

    setTurns([
      ...base,
      { id: userId, role: 'user', text },
      { id: assistantId, role: 'assistant', reasoning: '', content: '', usage: null, error: null, pending: true, stopped: false },
    ]);
    setInput('');
    setSending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let segment = await streamTurn(text, history, assistantId, controller, { reasoning: '', content: '' });
      let rounds = 0;

      // Hết token giữa chừng: tự tiếp tục, phần mới nối vào cùng khung trả lời (lượt tiếp tục không hiển thị).
      while (segment.truncated && rounds < MAX_AUTO_CONTINUE && !controller.signal.aborted) {
        rounds += 1;
        const soFar = segment.reasoning ? `<think>${segment.reasoning}</think>${segment.content}` : segment.content;
        const continueHistory: [string, string][] = [...history, [text, soFar]];
        segment = await streamTurn(CONTINUE_PROMPT, continueHistory, assistantId, controller, {
          reasoning: segment.reasoning,
          content: segment.content,
        });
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

  /** Tạo lại câu trả lời: bỏ lượt hiện tại và gửi lại câu hỏi của người dùng. */
  const regenerate = (assistantId: string) => {
    if (sending) return;
    const idx = turns.findIndex((t) => t.id === assistantId);
    if (idx < 1) return;
    const userTurn = turns[idx - 1];
    if (userTurn.role !== 'user') return;
    void send(userTurn.text, turns.slice(0, idx - 1));
  };

  const copyAnswer = async (turn: AssistantTurn) => {
    const text = finalAnswer(turn);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(turn.id);
      window.setTimeout(() => setCopiedId((id) => (id === turn.id ? null : id)), 1500);
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  };

  /** Lưu chỉ dẫn và tham số lên máy chủ. Các lượt sau sẽ dùng cấu hình này. */
  const saveSettings = async () => {
    setSaveState('saving');
    try {
      const res = await fetch('/api/chat/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system_prompt: systemPrompt, temperature, top_p: topP, thinking }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { settings: SavedSettings };
      setSystemPrompt(j.settings.system_prompt);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
    window.setTimeout(() => setSaveState('idle'), 2000);
  };

  const resetSystemPrompt = () => setSystemPrompt('');

  const stop = () => abortRef.current?.abort();

  const clearAll = () => {
    abortRef.current?.abort();
    setTurns([]);
    setSession(EMPTY_SESSION);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  };

  const empty = turns.length === 0;
  const canSend = !sending && input.trim().length > 0;

  // Đo token ngay khi gõ: ô nhập, và toàn bộ ngữ cảnh gửi đi (chỉ dẫn + lịch sử + ô nhập). Đây là ước tính.
  const liveTokens = useMemo(() => {
    const inputTokens = estimateTokens(input);
    const history = buildHistory(turns);
    const base = estimateTokens(effectiveSystemPrompt(systemPrompt)) + inputTokens;
    const context = history.reduce((sum, [u, a]) => sum + estimateTokens(u) + estimateTokens(a), base);
    return { input: inputTokens, context };
    // buildHistory chỉ phụ thuộc vào turns
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, turns, systemPrompt]);

  const suggestions = [
    v('Giải thích đệ quy bằng ví dụ đời thường', 'Explain recursion with an everyday example'),
    v('Viết hàm Python đọc CSV và tính trung bình một cột', 'Write a Python function that reads a CSV and averages a column'),
    v('Gợi ý 5 ý tưởng cho buổi họp nhóm tuần này', 'Suggest 5 ideas for this week’s team meeting'),
    v('Tóm tắt lợi ích và rủi ro của AI trong giáo dục', 'Summarize the benefits and risks of AI in education'),
  ];

  // Màn hình yêu cầu đăng nhập
  if (checked && authRequired) {
    return (
      <div className="relative flex min-h-[calc(100vh-3.5rem)] items-center justify-center overflow-hidden bg-[#0A0F1A] px-4 text-[#F8FAFC]">
        <Backdrop />
        <div className="relative w-full max-w-sm rounded-3xl border border-[#1E293B] bg-[#0B1220]/90 p-8 text-center shadow-2xl shadow-black/40 backdrop-blur">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#34D399] to-[#06B6D4] shadow-lg shadow-emerald-500/20">
            <MessageSquare className="h-7 w-7 text-[#04110B]" />
          </div>
          <h1 className="mt-5 text-xl font-bold">{v('Đăng nhập để chat', 'Sign in to chat')}</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            {v('Trò chuyện với mô hình và theo dõi token chỉ dành cho tài khoản đã đăng nhập.', 'Chatting with the model and tracking tokens is available to signed-in accounts only.')}
          </p>
          <a href="/auth/login?next=%2Fchat" className="btn-primary mt-6 inline-flex w-full items-center justify-center gap-2">
            <LogIn className="h-4 w-4" />
            {v('Đăng nhập', 'Sign in')}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-[calc(100vh-3.5rem)] min-h-[520px] flex-col overflow-hidden bg-[#0A0F1A] text-[#F8FAFC]">
      <Backdrop />

      {/* Thanh đầu trang */}
      <header className="relative z-10 shrink-0 border-b border-[#1E293B]/80 bg-[#0A0F1A]/80 backdrop-blur-md">
        <div className="mx-auto flex w-full items-center gap-3 px-4 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#34D399] to-[#06B6D4] shadow-md shadow-emerald-500/20">
            <Sparkles className="h-4.5 w-4.5 text-[#04110B]" />
          </div>
          <div className="min-w-0 mr-auto">
            <h1 className="text-[15px] font-bold leading-tight">Chat</h1>
            <p className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
              <span className={`h-1.5 w-1.5 rounded-full ${sending ? 'animate-pulse bg-[#FBBF24]' : 'bg-[#34D399]'}`} />
              {sending ? v('Đang trả lời…', 'Responding…') : v('Sẵn sàng', 'Ready')}
            </p>
          </div>

          {/* Chế độ suy nghĩ: phân đoạn hai nút */}
          <div role="group" aria-label={v('Chế độ trả lời', 'Response mode')} className="flex rounded-full border border-[#26324D] bg-[#0B1220] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setThinking(true)}
              aria-pressed={thinking}
              className={`flex items-center gap-1 rounded-full px-3 py-1.5 transition-colors ${thinking ? 'bg-[#34D399]/15 text-[#6EE7B7]' : 'text-[#64748B] hover:text-[#CBD5E1]'}`}
            >
              <Brain className="h-3.5 w-3.5" />
              {v('Suy nghĩ', 'Thinking')}
            </button>
            <button
              type="button"
              onClick={() => setThinking(false)}
              aria-pressed={!thinking}
              className={`flex items-center gap-1 rounded-full px-3 py-1.5 transition-colors ${!thinking ? 'bg-[#FF9F1C]/15 text-[#FFC777]' : 'text-[#64748B] hover:text-[#CBD5E1]'}`}
            >
              <Zap className="h-3.5 w-3.5" />
              {v('Nhanh', 'Fast')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowSettings((x) => !x)}
            aria-expanded={showSettings}
            aria-label={v('Cài đặt', 'Settings')}
            className={`rounded-xl border p-2 transition-colors ${showSettings ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#6EE7B7]' : 'border-[#26324D] text-[#94A3B8] hover:bg-[#121B2E] hover:text-[#F8FAFC]'}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={clearAll}
            disabled={empty && session.total === 0}
            aria-label={v('Xóa cuộc trò chuyện', 'Clear conversation')}
            className="rounded-xl border border-[#26324D] p-2 text-[#94A3B8] transition-colors hover:bg-[#121B2E] hover:text-[#FCA5A5] disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {showSettings && (
          <div className="mx-auto grid w-full grid-cols-1 gap-4 px-4 pb-4 sm:grid-cols-2">
            <SliderCard
              label="Temperature"
              value={temperature}
              min={0}
              max={1}
              step={0.05}
              onChange={setTemperature}
              hint={v('Càng cao càng sáng tạo', 'Higher = more creative')}
            />
            <SliderCard label="Top-p" value={topP} min={0} max={1} step={0.01} onChange={setTopP} hint={v('Giới hạn tập từ được chọn', 'Limits the token pool')} />

            <div className="rounded-2xl border border-[#1E293B] bg-[#0B1220]/90 p-4 sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="chat-system-prompt" className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  {v('Chỉ dẫn hệ thống', 'System prompt')}
                </label>
                <span className="font-mono text-[11px] text-[#64748B]">
                  {systemPrompt.length.toLocaleString()} / {MAX_SYSTEM_PROMPT_CHARS.toLocaleString()} · ~
                  {fmt(estimateTokens(effectiveSystemPrompt(systemPrompt)))} tok
                </span>
              </div>
              <textarea
                id="chat-system-prompt"
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value.slice(0, MAX_SYSTEM_PROMPT_CHARS))}
                disabled={!settingsLoaded}
                rows={5}
                placeholder={DEFAULT_SYSTEM_PROMPT}
                className="mt-2 w-full resize-y rounded-xl border border-[#26324D] bg-[#0A0F1A] p-3 text-sm leading-relaxed text-[#E2E8F0] placeholder-[#475569] outline-none transition-colors focus:border-[#34D399]/50 disabled:opacity-50"
              />
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                {v(
                  'Để trống sẽ dùng chỉ dẫn mặc định. Thay đổi được áp dụng cho các lượt sau khi bạn lưu.',
                  'Leave empty to use the default instruction. Changes apply to new messages after you save.'
                )}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={resetSystemPrompt}
                  disabled={!settingsLoaded || systemPrompt.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#26324D] px-3 py-1.5 text-xs text-[#94A3B8] transition-colors hover:bg-[#121B2E] hover:text-[#F8FAFC] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {v('Khôi phục mặc định', 'Reset to default')}
                </button>
                <button
                  type="button"
                  onClick={() => void saveSettings()}
                  disabled={!settingsLoaded || saveState === 'saving'}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-[#34D399] to-[#06B6D4] px-3 py-1.5 text-xs font-semibold text-[#04110B] transition-all hover:brightness-110 disabled:opacity-40"
                >
                  {saveState === 'saved' ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  {saveState === 'saving'
                    ? v('Đang lưu…', 'Saving…')
                    : saveState === 'saved'
                      ? v('Đã lưu', 'Saved')
                      : saveState === 'error'
                        ? v('Lưu lỗi, thử lại', 'Save failed, retry')
                        : v('Lưu cài đặt', 'Save settings')}
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Thống kê token của phiên */}
      <div className="relative z-10 shrink-0 px-4 py-2">
        <div className="mx-auto flex w-full flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
          <span className="mr-1 font-semibold uppercase tracking-wider">{v('Phiên này · ước tính', 'Session · estimated')}</span>
          <Chip label={v('Vào', 'In')} value={fmt(session.input)} />
          <Chip label={v('Ra', 'Out')} value={fmt(session.output)} />
          <Chip label={v('Tổng', 'Total')} value={fmt(session.total)} accent />
        </div>
      </div>

      {/* Hội thoại */}
      <div ref={scrollRef} className="relative z-10 min-h-0 flex-1 overflow-y-auto scroll-smooth px-4 pb-6 pt-2">
        <div className="mx-auto w-full space-y-7">
          {empty && (
            <EmptyState
              title={v('Bạn muốn hỏi điều gì?', 'What would you like to ask?')}
              desc={v('Gõ câu hỏi bên dưới hoặc chọn một gợi ý để bắt đầu.', 'Type below or pick a suggestion to get started.')}
              suggestions={suggestions}
              onPick={(s) => void send(s, [])}
            />
          )}

          {turns.map((t, i) =>
            t.role === 'user' ? (
              <UserMessage key={t.id} text={t.text} />
            ) : (
              <AssistantMessage
                key={t.id}
                turn={t}
                locale={locale}
                copied={copiedId === t.id}
                canRegenerate={!sending && i > 0 && turns[i - 1].role === 'user'}
                onCopy={() => void copyAnswer(t)}
                onRegenerate={() => regenerate(t.id)}
              />
            )
          )}
        </div>
      </div>

      {/* Ô nhập */}
      <div className="relative z-10 shrink-0 bg-gradient-to-t from-[#0A0F1A] via-[#0A0F1A] to-transparent px-4 pb-4 pt-3">
        <div className="mx-auto w-full">
          <div className="flex items-end gap-2 rounded-2xl border border-[#26324D] bg-[#0B1220]/95 p-2 shadow-xl shadow-black/30 transition-colors focus-within:border-[#34D399]/50">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT_CHARS))}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder={v('Nhập tin nhắn…', 'Type a message…')}
              aria-label={v('Tin nhắn', 'Message')}
              className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-[#F8FAFC] placeholder-[#64748B] outline-none"
            />
            {sending ? (
              <button
                type="button"
                onClick={stop}
                aria-label={v('Dừng', 'Stop')}
                className="mb-0.5 mr-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1A2540] text-[#F8FAFC] transition-colors hover:bg-[#243457]"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send(input)}
                disabled={!canSend}
                aria-label={v('Gửi', 'Send')}
                className="mb-0.5 mr-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#34D399] to-[#06B6D4] text-[#04110B] shadow-md shadow-emerald-500/20 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-[#64748B]">
            <span>{v('Enter để gửi · Shift + Enter để xuống dòng', 'Enter to send · Shift + Enter for a new line')}</span>
            <div className="flex items-center gap-3 font-mono tabular-nums">
              {input.length > 6000 && (
                <span className={input.length >= MAX_INPUT_CHARS ? 'text-[#FCA5A5]' : ''}>
                  {input.length.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}
                </span>
              )}
              <span title={v('Ước tính, chưa gửi', 'Estimate, not sent yet')}>
                {v('Tin nhắn', 'Message')} ~{fmt(liveTokens.input)} tok
              </span>
              <span title={v('Toàn bộ ngữ cảnh sẽ gửi đi, ước tính', 'Full context to be sent, estimated')}>
                {v('Ngữ cảnh', 'Context')} ~{fmt(liveTokens.context)} tok
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Thành phần con                              */
/* -------------------------------------------------------------------------- */

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-[#34D399]/[0.07] blur-3xl" />
      <div className="absolute bottom-0 right-0 h-[360px] w-[480px] rounded-full bg-[#06B6D4]/[0.05] blur-3xl" />
    </div>
  );
}

function Chip({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 tabular-nums ${
        accent ? 'border-[#34D399]/30 bg-[#34D399]/10 text-[#6EE7B7]' : 'border-[#1E293B] bg-[#0B1220] text-[#94A3B8]'
      }`}
    >
      <span className="text-[#64748B]">{label}</span>
      <span className="font-mono font-semibold text-[#E2E8F0]">{value}</span>
    </span>
  );
}

function SliderCard({
  label,
  value,
  min,
  max,
  step,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-[#1E293B] bg-[#0B1220]/90 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">{label}</span>
        <span className="font-mono text-sm font-semibold text-[#6EE7B7]">{value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mt-3 w-full accent-[#34D399]"
      />
      <p className="mt-1.5 text-[11px] text-[#64748B]">{hint}</p>
    </div>
  );
}

function EmptyState({
  title,
  desc,
  suggestions,
  onPick,
}: {
  title: string;
  desc: string;
  suggestions: string[];
  onPick: (s: string) => void;
}) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#34D399] to-[#06B6D4] shadow-lg shadow-emerald-500/20">
        <Sparkles className="h-7 w-7 text-[#04110B]" />
      </div>
      <h2 className="mt-5 text-2xl font-bold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-[#94A3B8]">{desc}</p>
      <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="group rounded-2xl border border-[#1E293B] bg-[#0B1220]/80 p-4 text-left text-sm leading-relaxed text-[#CBD5E1] transition-all hover:-translate-y-0.5 hover:border-[#34D399]/40 hover:bg-[#0F1A2E] hover:text-[#F8FAFC]"
          >
            <span className="mb-2 block text-[#34D399] opacity-70 group-hover:opacity-100">→</span>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function UserMessage({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-gradient-to-br from-[#34D399] to-[#10B981] px-4 py-3 text-[15px] leading-relaxed text-[#04110B] shadow-lg shadow-emerald-900/20">
        {text}
      </div>
    </div>
  );
}

function AssistantMessage({
  turn,
  locale,
  copied,
  canRegenerate,
  onCopy,
  onRegenerate,
}: {
  turn: AssistantTurn;
  locale: string;
  copied: boolean;
  canRegenerate: boolean;
  onCopy: () => void;
  onRegenerate: () => void;
}) {
  const en = locale === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const inline = turn.reasoning ? null : splitThink(turn.content);
  const thinkingText = turn.reasoning || inline?.thinking || '';
  const answerText = turn.reasoning ? turn.content : inline?.answer ?? '';
  const answerReady = answerText.trim().length > 0;

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#34D399] to-[#06B6D4] shadow-md shadow-emerald-500/15">
        <Sparkles className="h-4 w-4 text-[#04110B]" />
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        {thinkingText.trim() && (
          <details
            className="group rounded-xl border border-[#1E293B] bg-[#0B1220]/70 px-3.5 py-2.5"
            open={turn.pending && !answerReady}
          >
            <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-[#94A3B8] [&::-webkit-details-marker]:hidden">
              <Brain className="h-3.5 w-3.5 text-[#6EE7B7]" />
              <span>{v('Quá trình suy nghĩ', 'Reasoning')}</span>
              {typeof turn.usage?.reasoning_tokens === 'number' && (
                <span className="rounded-full bg-[#1E293B] px-2 py-0.5 font-mono text-[10px] text-[#94A3B8]">
                  {fmt(turn.usage.reasoning_tokens)} tok
                </span>
              )}
              <ChevronDown className="ml-auto h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            </summary>
            <div className="chat-md mt-2.5 border-l-2 border-[#34D399]/30 pl-3 text-[13px] italic text-[#94A3B8]">
              <ReasoningBody text={thinkingText.trim()} pending={turn.pending} />
            </div>
          </details>
        )}

        {answerReady ? (
          <div className="chat-md rounded-2xl rounded-tl-md border border-[#1E293B] bg-[#0F1729]/80 px-4 py-3 text-[15px] leading-relaxed text-[#E2E8F0] shadow-lg shadow-black/20">
            <SafeMarkdown text={answerText.trim()} />
          </div>
        ) : turn.pending && !turn.error ? (
          <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#1E293B] bg-[#0F1729]/80 px-4 py-3.5" aria-label={v('Đang trả lời', 'Responding')}>
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#34D399]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#34D399] [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#34D399] [animation-delay:300ms]" />
          </div>
        ) : null}

        {turn.stopped && <p className="text-xs italic text-[#64748B]">{v('Đã dừng trả lời.', 'Response stopped.')}</p>}

        {turn.error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="mr-auto">{turn.error}</span>
            {canRegenerate && (
              <button type="button" onClick={onRegenerate} className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/30 px-2.5 py-1 text-xs font-semibold text-[#FECACA] hover:bg-[#EF4444]/10">
                <RefreshCw className="h-3 w-3" />
                {v('Thử lại', 'Retry')}
              </button>
            )}
          </div>
        )}

        {/* Thao tác và số liệu */}
        {!turn.pending && (answerReady || turn.error) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1">
            {answerReady && (
              <div className="flex items-center gap-1">
                <button type="button" onClick={onCopy} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[#64748B] transition-colors hover:bg-[#121B2E] hover:text-[#CBD5E1]">
                  {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? v('Đã chép', 'Copied') : v('Sao chép', 'Copy')}
                </button>
                {canRegenerate && (
                  <button type="button" onClick={onRegenerate} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[#64748B] transition-colors hover:bg-[#121B2E] hover:text-[#CBD5E1]">
                    <RefreshCw className="h-3.5 w-3.5" />
                    {v('Tạo lại', 'Regenerate')}
                  </button>
                )}
              </div>
            )}
            {turn.usage && <UsageLine usage={turn.usage} locale={locale} />}
          </div>
        )}
      </div>
    </div>
  );
}

function UsageLine({ usage, locale }: { usage: Usage; locale: string }) {
  const en = locale === 'en';
  const hasTokens = typeof usage.total_tokens === 'number';

  return (
    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#64748B] tabular-nums">
      {hasTokens ? (
        <>
          <Chip label={en ? 'in' : 'vào'} value={fmt(usage.prompt_tokens)} />
          <Chip
            label={en ? 'out' : 'ra'}
            value={
              typeof usage.reasoning_tokens === 'number' && typeof usage.answer_tokens === 'number'
                ? `${fmt(usage.completion_tokens)} (${fmt(usage.reasoning_tokens)} + ${fmt(usage.answer_tokens)})`
                : fmt(usage.completion_tokens)
            }
          />
          <Chip label={en ? 'total' : 'tổng'} value={fmt(usage.total_tokens)} accent />
        </>
      ) : (
        <span className="rounded-full border border-[#1E293B] px-2.5 py-1">{en ? 'tokens unavailable' : 'không đo được token'}</span>
      )}
      {hasTokens && (
        <span className="rounded-full border border-[#1E293B] px-2 py-0.5 text-[10px] text-[#64748B]">
          {usage.measured === 'api' ? (en ? 'counted by API' : 'đo bởi API') : en ? 'estimated' : 'ước tính'}
        </span>
      )}
      {usage.tok_per_s != null && <span className="px-1">{usage.tok_per_s} tok/s</span>}
      {usage.ttft_s != null && <span className="px-1">TTFT {usage.ttft_s}s</span>}
      {usage.total_s != null && <span className="px-1">{usage.total_s}s</span>}
    </div>
  );
}
