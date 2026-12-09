'use client';

import React, { useEffect, useRef, useState } from 'react';
import { SafeMarkdown } from '@/components/chat/SafeMarkdown';
import { ARTES_MAX_HISTORY, ARTES_MAX_MESSAGE_CHARS } from '@/lib/artes/validate';
import styles from './artes.module.css';

type Msg = { role: 'user' | 'assistant'; content: string; pending?: boolean; failed?: boolean };

const SUGGESTIONS = ['Giới thiệu các tính năng của SONNESTRA', 'Viết cho tôi một kịch bản ngắn', 'Gợi ý ý tưởng video quảng cáo'];

/** Ghép các lượt đã hoàn thành thành cặp (người dùng, Artes), giữ tối đa ARTES_MAX_HISTORY. */
function buildHistory(messages: Msg[]): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < messages.length - 1; i++) {
    const u = messages[i];
    const a = messages[i + 1];
    if (u.role === 'user' && a.role === 'assistant' && !a.pending && !a.failed && a.content) {
      pairs.push([u.content, a.content]);
      i++;
    }
  }
  return pairs.slice(-ARTES_MAX_HISTORY);
}

export function ArtesChat({ active, onClose }: { active: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Hủy request đang chạy khi rời trang
  useEffect(() => () => abortRef.current?.abort(), []);

  function patchLast(fn: (m: Msg) => Msg) {
    setMessages((prev) => {
      if (!prev.length) return prev;
      const next = prev.slice();
      next[next.length - 1] = fn(next[next.length - 1]);
      return next;
    });
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    const history = buildHistory(messages);
    setMessages((prev) => [...prev, { role: 'user', content: message }, { role: 'assistant', content: '', pending: true }]);
    setInput('');
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch('/api/artes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error?.message ?? 'Không gửi được tin nhắn.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let done = false;
      while (!done) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf('\n\n')) !== -1) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 2);
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (payload === '[DONE]') {
            done = true;
            break;
          }
          const evt = JSON.parse(payload) as { content?: string; error?: string };
          if (evt.error) {
            patchLast((m) => ({ ...m, pending: false, failed: true, content: evt.error ?? 'Lỗi không xác định.' }));
          } else if (evt.content) {
            patchLast((m) => ({ ...m, pending: false, content: m.content + evt.content }));
          }
        }
      }
      patchLast((m) => ({ ...m, pending: false }));
    } catch (err) {
      if (ctrl.signal.aborted) return;
      const msg = err instanceof Error ? err.message : 'Không gửi được tin nhắn.';
      patchLast((m) => ({ ...m, pending: false, failed: true, content: msg }));
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function clear() {
    abortRef.current?.abort();
    setMessages([]);
    setBusy(false);
  }

  return (
    <div className={styles.chatRoot}>
      <header className={styles.chatHeader}>
        <span className={styles.chatTitle}>
          <span aria-hidden className={styles.statusDot} />
          Artes
        </span>
        <div className={styles.chatHeaderActions}>
          <button type="button" className={styles.iconBtn} onClick={clear} disabled={!messages.length} aria-label="Xóa cuộc trò chuyện">
            Xóa
          </button>
          <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Đóng khung chat">
            ✕
          </button>
        </div>
      </header>

      <div ref={listRef} className={styles.messages} aria-live="polite">
        {messages.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.greeting}>Chào bạn, mình là Artes. Bạn cần hỗ trợ gì hôm nay?</p>
            <div className={styles.chips}>
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className={styles.chip} onClick={() => send(s)} disabled={busy}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? styles.bubbleUser : `${styles.bubbleArtes} ${m.failed ? styles.bubbleError : ''}`}>
            {m.role === 'assistant' && m.pending && !m.content ? (
              <span className={styles.typing}>Artes đang trả lời…</span>
            ) : m.role === 'assistant' && !m.failed ? (
              <SafeMarkdown text={m.content} />
            ) : (
              <span className={styles.plain}>{m.content}</span>
            )}
          </div>
        ))}
      </div>

      <form
        className={styles.composer}
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
          ref={inputRef}
          className={styles.textarea}
          value={input}
          maxLength={ARTES_MAX_MESSAGE_CHARS}
          rows={2}
          placeholder="Nhập tin nhắn cho Artes…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          aria-label="Tin nhắn cho Artes"
        />
        <div className={styles.composerFoot}>
          <span className={styles.counter}>
            {input.length}/{ARTES_MAX_MESSAGE_CHARS}
          </span>
          <button type="submit" className={styles.sendBtn} disabled={busy || !input.trim()}>
            Gửi
          </button>
        </div>
      </form>
    </div>
  );
}
