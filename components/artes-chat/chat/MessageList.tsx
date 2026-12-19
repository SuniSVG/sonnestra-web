'use client';

import { useEffect, useRef } from 'react';
import { Copy, RefreshCw, Table2, AlertCircle } from 'lucide-react';
import ArtesMarkdown from './ArtesMarkdown';
import ArtesCharacter from './ArtesCharacter';
import { ARTES_PERSONA } from '@/lib/artes-chat/persona';
import type { ArtifactDTO, MessageDTO } from '@/lib/artes-chat/types';
import { USER_MESSAGES } from '@/lib/artes-chat/errors';
import { isInflight } from '@/lib/artes-chat/status';

interface Props {
  messages: MessageDTO[];
  artifacts: ArtifactDTO[];
  streaming: boolean;
  /** Vừa gửi, server chưa trả về tin trợ lý: hiện dòng đang suy nghĩ. */
  pendingReply?: boolean;
  onRegenerate: () => void;
  onRetry: () => void;
  onOpenArtifact: (id: string) => void;
}

export default function MessageList({ messages, artifacts, streaming, pendingReply = false, onRegenerate, onRetry, onOpenArtifact }: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  const lastId = messages[messages.length - 1]?.id;

  // Tự cuộn xuống khi có nội dung mới, trừ khi người dùng đang đọc lên trên.
  useEffect(() => {
    const el = endRef.current;
    if (!el) return;
    const scroller = el.parentElement;
    if (!scroller) return;
    const nearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 160;
    if (nearBottom || !streaming) el.scrollIntoView({ block: 'end', behavior: streaming ? 'auto' : 'smooth' });
  }, [messages, streaming, lastId]);

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <div className="ac-thread" role="log" aria-live="polite">
      {messages.map((m) => {
        if (m.role === 'user') {
          return (
            <div key={m.id} className="ac-row ac-row-user">
              <div className="ac-bubble-user">{m.content}</div>
            </div>
          );
        }

        const isStreaming = isInflight(m.status);
        const failed = m.status === 'error';
        const msgArtifacts = artifacts.filter((a) => a.messageId === m.id);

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
                  <button type="button" className="ac-chip" onClick={onRetry}>Thử lại</button>
                </div>
              ) : m.content ? (
                <ArtesMarkdown text={m.content} />
              ) : null}

              {isStreaming && !m.content && !failed && <span className="ac-muted">{ARTES_PERSONA.name} đang suy nghĩ…</span>}
              {isStreaming && <span className="ac-caret" aria-label={`${ARTES_PERSONA.name} đang trả lời`} />}

              {!isStreaming && !failed && (
                <div className="ac-actions">
                  <button type="button" className="ac-icon-btn" title="Sao chép" aria-label="Sao chép câu trả lời"
                    onClick={() => navigator.clipboard?.writeText(m.content).catch(() => {})}>
                    <Copy size={15} />
                  </button>
                  {m.id === lastAssistantId && !streaming && (
                    <button type="button" className="ac-icon-btn" title="Tạo lại" aria-label="Tạo lại câu trả lời" onClick={onRegenerate}>
                      <RefreshCw size={15} />
                    </button>
                  )}
                  {msgArtifacts.length > 0 && (
                    <button type="button" className="ac-chip" onClick={() => onOpenArtifact(msgArtifacts[0].id)}>
                      <Table2 size={14} /> Mở trong Bảng
                    </button>
                  )}
                  {m.status === 'truncated' && <span className="ac-muted">Câu trả lời bị cắt do giới hạn độ dài</span>}
                </div>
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
            <span className="ac-muted">{ARTES_PERSONA.name} đang suy nghĩ…</span>
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
