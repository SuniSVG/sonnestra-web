'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Copy, Check, Pencil, RefreshCw, Square, Table2, ThumbsDown, ThumbsUp, Volume2, VolumeX,
} from 'lucide-react';
import ArtesMarkdown from './ArtesMarkdown';
import ArtesCharacter from './ArtesCharacter';
import MessageFiles from './MessageFiles';
import { extractFiles } from '@/lib/artes-chat/files';
import FeedbackPanel, { type FeedbackDetails } from './FeedbackPanel';
import type { SpeechState } from './useArtesSpeech';
import { ARTES_PERSONA } from '@/lib/artes-chat/persona';
import type { ArtifactDTO, FeedbackDTO, MessageDTO } from '@/lib/artes-chat/types';
import { USER_MESSAGES } from '@/lib/artes-chat/errors';
import { formatWait, isInflight, isRateable, isSlowWait, isStoppable } from '@/lib/artes-chat/status';

export interface MessageListProps {
  messages: MessageDTO[];
  artifacts: ArtifactDTO[];
  feedback: Record<string, FeedbackDTO>;
  /** Có tin trợ lý đang chờ/đang sinh. */
  streaming: boolean;
  /** Vừa gửi, server chưa trả về tin trợ lý: hiện dòng đang suy nghĩ. */
  pendingReply: boolean;
  editingId: string | null;
  speech: SpeechState | null;
  onEditStart: (id: string) => void;
  onEditCancel: () => void;
  onEditSubmit: (id: string, text: string) => void;
  onRegenerate: () => void;
  onRetry: () => void;
  onStop: (id: string) => void;
  onRate: (id: string, rating: 'like' | 'dislike' | null, details?: FeedbackDetails) => void;
  onSpeak: (id: string, text: string) => void;
  onStopSpeech: () => void;
  onOpenArtifact: (id: string) => void;
  /** Gửi tin vào chat (dùng cho nút "Sửa bằng AI" của file). */
  onSendText: (text: string) => Promise<boolean>;
}

export default function MessageList(p: MessageListProps) {
  const { messages, artifacts, feedback, streaming, pendingReply, editingId, speech } = p;
  const endRef = useRef<HTMLDivElement>(null);
  const lastId = messages[messages.length - 1]?.id;
  const [fbOpenId, setFbOpenId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Tự cuộn xuống khi có nội dung mới, trừ khi người dùng đang đọc lên trên.
  useEffect(() => {
    const el = endRef.current;
    const scroller = el?.parentElement;
    if (!el || !scroller) return;
    const nearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 160;
    if (nearBottom || !streaming) el.scrollIntoView({ block: 'end', behavior: streaming ? 'auto' : 'smooth' });
  }, [messages, streaming, lastId]);

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  const copy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopiedId(id);
        setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1500);
      },
      () => {},
    );
  };

  return (
    <div className="ac-thread" role="log" aria-live="polite">
      {messages.map((m) => {
        if (m.role === 'user') {
          const tmp = m.id.startsWith('tmp-');
          if (editingId === m.id) {
            return (
              <div key={m.id} className="ac-row ac-row-user">
                <UserEditor
                  initial={m.content}
                  onCancel={p.onEditCancel}
                  onSubmit={(text) => p.onEditSubmit(m.id, text)}
                />
              </div>
            );
          }
          return (
            <div key={m.id} className="ac-row ac-row-user">
              <div className="ac-bubble-user">{m.content}</div>
              <div className="ac-user-actions">
                <button
                  type="button"
                  className="ac-icon-btn"
                  title={copiedId === m.id ? 'Đã chép' : 'Sao chép'}
                  aria-label="Sao chép tin nhắn"
                  onClick={() => copy(m.id, m.content)}
                >
                  {copiedId === m.id ? <Check size={15} /> : <Copy size={15} />}
                </button>
                <button
                  type="button"
                  className="ac-icon-btn"
                  title="Sửa và gửi lại"
                  aria-label="Sửa tin nhắn"
                  disabled={streaming || tmp}
                  onClick={() => p.onEditStart(m.id)}
                >
                  <Pencil size={15} />
                </button>
              </div>
            </div>
          );
        }

        const isStreaming = isInflight(m.status);
        const failed = m.status === 'error';
        const stopped = m.status === 'stopped';
        const tmp = m.id.startsWith('tmp-');
        const msgArtifacts = artifacts.filter((a) => a.messageId === m.id);
        const fb = feedback[m.id];
        const speaking = speech?.messageId === m.id;

        return (
          <div key={m.id} className="ac-row ac-row-assistant">
            <div className="ac-avatar" aria-hidden="true">
              <ArtesCharacter pose={isStreaming && !m.content ? 'curious' : 'happy'} size={28} />
            </div>
            <div className="ac-assistant-body">
              {failed ? (
                <div className="ac-error-inline">
                  <AlertCircle size={16} />
                  <span>{USER_MESSAGES[(m.errorCode as keyof typeof USER_MESSAGES) ?? 'internal'] ?? USER_MESSAGES.internal}</span>
                  <button type="button" className="ac-chip" onClick={p.onRetry}>Thử lại</button>
                </div>
              ) : m.content ? (
                <ArtesMarkdown text={m.content} />
              ) : null}

              {!failed && !isStreaming && m.content && (
                <MessageFiles files={extractFiles(m.content)} busy={streaming} onSend={p.onSendText} />
              )}

              {stopped && <span className="ac-muted ac-stopped">Đã dừng trước khi trả lời xong.</span>}
              {isStreaming && !m.content && !failed && <ThinkingLine since={new Date(m.createdAt).getTime()} />}
              {isStreaming && <span className="ac-caret" aria-label={`${ARTES_PERSONA.name} đang trả lời`} />}

              {speaking && speech && (
                <div className="ac-speech-status" aria-live="polite">
                  {speech.phase === 'loading'
                    ? `Đang tạo giọng đọc… ${Math.round(speech.progress * 100)}%`
                    : 'Đang đọc…'}
                </div>
              )}

              {!failed && !tmp && (
                <div className="ac-actions">
                  {isStoppable(m.status) && (
                    <button type="button" className="ac-chip ac-chip-danger" onClick={() => p.onStop(m.id)}>
                      <Square size={12} /> Dừng
                    </button>
                  )}

                  {!isStreaming && m.content && (
                    <>
                      <button type="button" className="ac-icon-btn" title={copiedId === m.id ? 'Đã chép' : 'Sao chép'}
                        aria-label="Sao chép câu trả lời" onClick={() => copy(m.id, m.content)}>
                        {copiedId === m.id ? <Check size={15} /> : <Copy size={15} />}
                      </button>

                      <button type="button" className={`ac-icon-btn${speaking ? ' ac-on' : ''}`}
                        title={speaking ? 'Dừng đọc' : 'Đọc to (VieNeu)'}
                        aria-label={speaking ? 'Dừng đọc' : 'Đọc to câu trả lời'}
                        onClick={() => (speaking ? p.onStopSpeech() : p.onSpeak(m.id, m.content))}>
                        {speaking ? <VolumeX size={15} /> : <Volume2 size={15} />}
                      </button>

                      {isRateable(m.status) && (
                        <>
                          <button type="button" className={`ac-icon-btn${fb?.rating === 'like' ? ' ac-on-good' : ''}`}
                            title="Hữu ích" aria-label="Hữu ích" aria-pressed={fb?.rating === 'like'}
                            onClick={() => {
                              setFbOpenId(null);
                              p.onRate(m.id, fb?.rating === 'like' ? null : 'like');
                            }}>
                            <ThumbsUp size={15} />
                          </button>
                          <button type="button" className={`ac-icon-btn${fb?.rating === 'dislike' ? ' ac-on-bad' : ''}`}
                            title="Chưa tốt" aria-label="Chưa tốt" aria-pressed={fb?.rating === 'dislike'}
                            onClick={() => setFbOpenId(fbOpenId === m.id ? null : m.id)}>
                            <ThumbsDown size={15} />
                          </button>
                        </>
                      )}

                      {m.id === lastAssistantId && !streaming && (
                        <button type="button" className="ac-icon-btn" title="Tạo lại" aria-label="Tạo lại câu trả lời"
                          onClick={p.onRegenerate}>
                          <RefreshCw size={15} />
                        </button>
                      )}

                      {msgArtifacts.length > 0 && (
                        <button type="button" className="ac-chip" onClick={() => p.onOpenArtifact(msgArtifacts[0].id)}>
                          <Table2 size={14} /> Mở trong Bảng
                        </button>
                      )}

                      {m.status === 'truncated' && <span className="ac-muted">Câu trả lời bị cắt do giới hạn độ dài</span>}
                    </>
                  )}
                </div>
              )}

              {fbOpenId === m.id && (
                <FeedbackPanel
                  initial={fb?.rating === 'dislike' ? fb : undefined}
                  onClear={fb ? () => { setFbOpenId(null); p.onRate(m.id, null); } : undefined}
                  onCancel={() => setFbOpenId(null)}
                  onSubmit={(details) => {
                    setFbOpenId(null);
                    p.onRate(m.id, 'dislike', details);
                  }}
                />
              )}
              {fb && fbOpenId !== m.id && (
                <span className="ac-muted ac-fb-note">
                  {fb.rating === 'like' ? 'Bạn đã đánh giá: hữu ích.' : 'Bạn đã đánh giá: chưa tốt. Cảm ơn phản hồi.'}
                </span>
              )}
            </div>
          </div>
        );
      })}
      {pendingReply && (
        <div className="ac-row ac-row-assistant">
          <div className="ac-avatar" aria-hidden="true">
            <ArtesCharacter pose="curious" size={28} />
          </div>
          <div className="ac-assistant-body">
            <ThinkingLine />
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}

function UserEditor({ initial, onCancel, onSubmit }: { initial: string; onCancel: () => void; onSubmit: (t: string) => void }) {
  const [text, setText] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  const trimmed = text.trim();
  const submit = () => {
    if (trimmed && trimmed !== initial.trim()) onSubmit(trimmed);
    else onCancel();
  };

  return (
    <div className="ac-user-editor">
      <textarea
        ref={ref}
        rows={3}
        value={text}
        maxLength={8000}
        aria-label="Sửa tin nhắn"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape') onCancel();
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <div className="ac-fb-actions">
        <span className="ac-muted">Gửi lại sẽ tạo một nhánh mới. Các câu trả lời cũ vẫn được giữ.</span>
        <span className="ac-spacer" />
        <button type="button" className="ac-chip" onClick={onCancel}>Hủy</button>
        <button type="button" className="ac-send-chip" onClick={submit} disabled={!trimmed}>Gửi lại</button>
      </div>
    </div>
  );
}

/**
 * Dòng "đang suy nghĩ": hiện số giây đã chờ để người dùng biết chưa bị treo.
 * Sau 60 giây, gợi ý bấm Dừng rồi thử lại.
 */
function ThinkingLine({ since }: { since?: number }) {
  const [start] = useState(() => since ?? Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const wait = now - start;
  const slow = isSlowWait(wait);
  return (
    <span className="ac-thinking">
      <span className="ac-muted">
        {ARTES_PERSONA.name} đang suy nghĩ… {formatWait(wait)}
      </span>
      {slow && <span className="ac-slow-hint">Đang lâu hơn bình thường. Bấm Dừng rồi thử lại nếu cần.</span>}
    </span>
  );
}
