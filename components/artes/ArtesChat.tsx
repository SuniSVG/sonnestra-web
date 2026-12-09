'use client';

import React, { useEffect, useRef, useState } from 'react';
import { SafeMarkdown } from '@/components/chat/SafeMarkdown';
import LocalizedLink from '@/components/i18n/LocalizedLink';
import { ARTES_MAX_HISTORY, ARTES_MAX_MESSAGE_CHARS } from '@/lib/artes/validate';
import { matchNavIntent, type NavTarget } from '@/lib/artes/nav';
import { ARTES_MAX_AUTO_CONTINUE, looksTruncated } from '@/lib/artes/continue';
import { ARTES_MAX_ATTACHMENT_BYTES, ATTACHMENT_MIME, kindFromMime } from '@/lib/artes/attachments';
import styles from './artes.module.css';

type Msg = {
  role: 'user' | 'assistant';
  content: string;
  pending?: boolean;
  failed?: boolean;
  nav?: NavTarget | null;
  attachmentName?: string;
  /** Tin tự động (Continue.) không hiện ra, chỉ dùng làm ngữ cảnh. */
  hidden?: boolean;
};

type Attachment = { name: string; dataUrl: string };

const SUGGESTIONS = ['Giới thiệu các tính năng của SONNESTRA', 'Dẫn tôi đến bảng giá', 'Gợi ý ý tưởng video quảng cáo'];
const ACCEPT = [...ATTACHMENT_MIME.image, ...ATTACHMENT_MIME.audio, ...ATTACHMENT_MIME.video].join(',');

/**
 * Thông điệp khi server trả lỗi. Netlify trả 502/504 bằng trang HTML (không có JSON),
 * nên phải đọc theo mã trạng thái thay vì chỉ dựa vào nội dung.
 */
async function httpErrorMessage(res: Response): Promise<string> {
  const data = await res.json().catch(() => null);
  if (data?.error?.message) return data.error.message;
  if (res.status === 401) return 'Bạn cần đăng nhập để trò chuyện với Artes.';
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    return `Máy chủ đang bận hoặc Artes trả lời quá lâu (lỗi ${res.status}). Bạn thử lại sau ít phút nhé.`;
  }
  return `Không gửi được tin nhắn (lỗi ${res.status}).`;
}

/** Ghép các lượt đã hoàn thành thành cặp (người dùng, Artes), giữ tối đa ARTES_MAX_HISTORY. */
function buildHistory(messages: Msg[]): [string, string][] {
  const visible = messages.filter((m) => !m.pending);
  const pairs: [string, string][] = [];
  for (let i = 0; i < visible.length - 1; i++) {
    const u = visible[i];
    const a = visible[i + 1];
    if (u.role === 'user' && a.role === 'assistant' && !a.failed && a.content) {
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
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function patchAt(index: number, fn: (m: Msg) => Msg) {
    setMessages((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const next = prev.slice();
      next[index] = fn(next[index]);
      return next;
    });
  }

  /** Gọi API và stream nội dung vào tin trả lời tại vị trí `index`. Trả về phần đã nhận và lỗi nếu có. */
  async function streamInto(index: number, message: string, history: [string, string][], att: Attachment | null) {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let received = '';
    try {
      const res = await fetch('/api/artes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history, attachment: att ? { name: att.name, dataUrl: att.dataUrl } : null }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        throw new Error(await httpErrorMessage(res));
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
          if (evt.error) throw new Error(evt.error);
          if (evt.content) {
            received += evt.content;
            patchAt(index, (m) => ({ ...m, pending: false, content: m.content + evt.content }));
          }
        }
      }
      return { received, error: null as string | null };
    } catch (err) {
      if (ctrl.signal.aborted) return { received, error: 'ABORTED' };
      const msg = err instanceof Error ? err.message : 'Không gửi được tin nhắn.';
      return { received, error: msg };
    } finally {
      abortRef.current = null;
    }
  }

  async function send(text: string) {
    const message = text.trim();
    if ((!message && !attachment) || busy) return;
    const att = attachment;
    const history = buildHistory(messages);
    const nav = matchNavIntent(message);
    const userIndex = messages.length;
    const replyIndex = userIndex + 1;

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: message || `(đã gửi ${att?.name ?? 'tệp'})`, attachmentName: att?.name },
      { role: 'assistant', content: '', pending: true, nav },
    ]);
    setInput('');
    setAttachment(null);
    setBusy(true);

    try {
      let result = await streamInto(replyIndex, message || 'Hãy mô tả nội dung của tệp này.', history, att);
      if (result.error === 'ABORTED') return;

      // Tự tiếp tục khi câu trả lời có vẻ bị cắt giữa chừng
      let continues = 0;
      while (!result.error && looksTruncated(result.received) && continues < ARTES_MAX_AUTO_CONTINUE) {
        continues++;
        const partial = result.received;
        const contHistory: [string, string][] = [...history, [message || 'Hãy mô tả nội dung của tệp này.', partial]].slice(-ARTES_MAX_HISTORY) as [string, string][];
        result = await streamInto(replyIndex, 'Continue.', contHistory, null);
        if (result.error === 'ABORTED') return;
      }

      if (result.error) {
        patchAt(replyIndex, (m) => ({ ...m, pending: false, failed: true, content: result.error ?? 'Lỗi không xác định.' }));
      } else {
        patchAt(replyIndex, (m) => ({ ...m, pending: false }));
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function clear() {
    abortRef.current?.abort();
    setMessages([]);
    setBusy(false);
    setAttachment(null);
  }

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    setAttachError(null);
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!kindFromMime(f.type)) {
      setAttachError('Chỉ nhận ảnh, âm thanh hoặc video.');
      return;
    }
    if (f.size > ARTES_MAX_ATTACHMENT_BYTES) {
      setAttachError('Tệp vượt quá 4 MB. Hãy chọn tệp nhỏ hơn.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAttachment({ name: f.name, dataUrl: String(reader.result) });
    reader.onerror = () => setAttachError('Không đọc được tệp này.');
    reader.readAsDataURL(f);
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
        {messages.map((m, i) =>
          m.hidden ? null : (
            <React.Fragment key={i}>
              <div className={m.role === 'user' ? styles.bubbleUser : `${styles.bubbleArtes} ${m.failed ? styles.bubbleError : ''}`}>
                {m.attachmentName && <div className={styles.fileChip}>📎 {m.attachmentName}</div>}
                {m.role === 'assistant' && m.pending && !m.content ? (
                  <span className={styles.typing}>Artes đang trả lời…</span>
                ) : m.role === 'assistant' && !m.failed ? (
                  <SafeMarkdown text={m.content} />
                ) : (
                  <span className={styles.plain}>{m.content}</span>
                )}
              </div>
              {m.role === 'assistant' && m.nav && (
                <LocalizedLink href={m.nav.path} className={styles.navBtn}>
                  Đi tới {m.nav.label} →
                </LocalizedLink>
              )}
            </React.Fragment>
          ),
        )}
      </div>

      <form
        className={styles.composer}
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        {attachment && (
          <div className={styles.attachRow}>
            <span className={styles.fileChip}>📎 {attachment.name}</span>
            <button type="button" className={styles.iconBtn} onClick={() => setAttachment(null)} aria-label="Bỏ tệp đính kèm">
              ✕
            </button>
          </div>
        )}
        {attachError && <div className={styles.attachError} role="alert">{attachError}</div>}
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
          <div className={styles.footLeft}>
            <button type="button" className={styles.attachBtn} onClick={() => fileRef.current?.click()} disabled={busy}>
              Đính kèm
            </button>
            <input ref={fileRef} type="file" accept={ACCEPT} onChange={onPickFile} hidden />
            <span className={styles.counter}>
              {input.length}/{ARTES_MAX_MESSAGE_CHARS}
            </span>
          </div>
          <button type="submit" className={styles.sendBtn} disabled={busy || (!input.trim() && !attachment)}>
            Gửi
          </button>
        </div>
      </form>
    </div>
  );
}
