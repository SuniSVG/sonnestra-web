'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PanelLeft, Table2 } from 'lucide-react';
import Sidebar from './Sidebar';
import ArtesCharacter from './ArtesCharacter';
import MessageList from './MessageList';
import Composer from './Composer';
import PanelBang from './PanelBang';
import { api, ArtesClientError } from '@/lib/artes-chat/client';
import { USER_MESSAGES } from '@/lib/artes-chat/errors';
import { isInflight } from '@/lib/artes-chat/status';
import type { ArtifactDTO, ConversationDTO, MessageDTO } from '@/lib/artes-chat/types';
import { ARTES_PERSONA } from '@/lib/artes-chat/persona';

/**
 * Web chỉ RENDER. Mọi nội dung hiển thị lấy từ Supabase qua API:
 * sau khi gửi, giao diện hỏi lại (poll) cho đến khi tin trợ lý không còn pending.
 * Không giữ hội thoại trong bộ nhớ trang: tải lại vẫn thấy đủ.
 */

const BASE_PATH = '/artes-chat';
const POLL_MS = 1200;
const SUGGESTIONS = [
  'Giải thích cho tôi một khái niệm khó hiểu',
  'Soạn một email xin nghỉ phép',
  'Lập bảng so sánh hai lựa chọn',
  'Viết một đoạn Python đọc file CSV',
];

function errMessage(err: unknown): string {
  if (err instanceof ArtesClientError) return err.message || USER_MESSAGES[err.code];
  return USER_MESSAGES.internal;
}

function placeholderUser(content: string): MessageDTO {
  return {
    id: `tmp-${Date.now()}`,
    seq: 0,
    role: 'user',
    content,
    status: 'complete',
    errorCode: null,
    latencyMs: null,
    tokensInEst: 0,
    tokensOutEst: 0,
    createdAt: new Date().toISOString(),
  };
}

export default function ArtesChatApp() {
  const [items, setItems] = useState<ConversationDTO[]>([]);
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [artifacts, setArtifacts] = useState<ArtifactDTO[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeArtifact, setActiveArtifact] = useState<string | null>(null);
  const artifactCount = useRef(0);

  const inflight = messages.some((m) => isInflight(m.status));
  const busy = sending || inflight;

  const queryRef = useRef(query);
  queryRef.current = query;

  const refreshList = useCallback(async () => {
    try {
      const { items } = await api.list(queryRef.current);
      setItems(items);
    } catch (err) {
      setError(errMessage(err));
    }
  }, []);

  /** Đọc lại trạng thái hội thoại từ Supabase và thay thế hiển thị. */
  const sync = useCallback(async (id: string) => {
    const r = await api.get(id);
    setMessages(r.messages);
    setArtifacts(r.artifacts);
    if (r.artifacts.length > artifactCount.current) {
      // Có bảng mới: mở panel ở mục mới nhất.
      setActiveArtifact(r.artifacts[r.artifacts.length - 1].id);
      setPanelOpen(true);
    }
    artifactCount.current = r.artifacts.length;
    return r;
  }, []);

  useEffect(() => {
    if (window.innerWidth < 900) setSideOpen(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(refreshList, query ? 300 : 0);
    return () => clearTimeout(t);
  }, [query, refreshList]);

  const setUrl = (id: string | null) => {
    const next = id ? `${BASE_PATH}?c=${id}` : BASE_PATH;
    if (window.location.pathname + window.location.search !== next) window.history.replaceState(null, '', next);
  };

  const loadConversation = useCallback(async (id: string) => {
    try {
      await sync(id);
      setActiveId(id);
      setError(null);
      setUrl(id);
    } catch (err) {
      setUrl(null);
      setActiveId(null);
      setMessages([]);
      setArtifacts([]);
      setError(errMessage(err));
    }
  }, [sync]);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get('c');
    if (c) loadConversation(c);
  }, [loadConversation]);

  // Đang có tin chờ: hỏi lại Supabase cho đến khi xong.
  useEffect(() => {
    if (!activeId || !inflight) return;
    const t = setInterval(() => {
      sync(activeId)
        .then(() => refreshList())
        .catch((err) => setError(errMessage(err)));
    }, POLL_MS);
    return () => clearInterval(t);
  }, [activeId, inflight, sync, refreshList]);

  const newChat = () => {
    setActiveId(null);
    setMessages([]);
    setArtifacts([]);
    artifactCount.current = 0;
    setPanelOpen(false);
    setError(null);
    setUrl(null);
    if (window.innerWidth < 900) setSideOpen(false);
  };

  const send = async (text: string) => {
    setError(null);
    setSending(true);
    const tmp = placeholderUser(text);
    setMessages((prev) => [...prev, tmp]);
    try {
      const r = await api.chat({ conversationId: activeId ?? undefined, message: text });
      setActiveId(r.conversationId);
      setUrl(r.conversationId);
      await sync(r.conversationId);
      refreshList();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tmp.id));
      setError(errMessage(err));
    } finally {
      setSending(false);
    }
  };

  const regenerate = async () => {
    if (!activeId || busy) return;
    setError(null);
    setSending(true);
    try {
      await api.chat({ conversationId: activeId, regenerate: true });
      await sync(activeId);
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setSending(false);
    }
  };

  const rename = async (id: string, title: string) => {
    try {
      await api.patch(id, { title });
      refreshList();
    } catch (err) {
      setError(errMessage(err));
    }
  };

  const togglePin = async (id: string) => {
    const c = items.find((i) => i.id === id);
    if (!c) return;
    try {
      await api.patch(id, { isPinned: !c.isPinned });
      refreshList();
    } catch (err) {
      setError(errMessage(err));
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Xóa cuộc trò chuyện này?')) return;
    try {
      await api.remove(id);
      if (id === activeId) newChat();
      refreshList();
    } catch (err) {
      setError(errMessage(err));
    }
  };

  const title = items.find((i) => i.id === activeId)?.title ?? (activeId ? 'Cuộc trò chuyện' : 'Chat mới');
  const isEmpty = messages.length === 0;

  return (
    <div className={`ac-root${sideOpen ? ' side-open' : ''}${panelOpen ? ' panel-open' : ''}`}>
      <aside className="ac-sidebar" aria-hidden={!sideOpen}>
        <Sidebar
          items={items}
          activeId={activeId}
          query={query}
          onQuery={setQuery}
          onNew={newChat}
          onSelect={(id) => {
            if (id !== activeId) loadConversation(id);
            if (window.innerWidth < 900) setSideOpen(false);
          }}
          onRename={rename}
          onTogglePin={togglePin}
          onDelete={remove}
          onCollapse={() => setSideOpen(false)}
        />
      </aside>
      {sideOpen && <button type="button" className="ac-scrim" aria-label="Đóng thanh bên" onClick={() => setSideOpen(false)} />}

      <main className="ac-main">
        <header className="ac-topbar">
          {!sideOpen && (
            <button type="button" className="ac-icon-btn" onClick={() => setSideOpen(true)} aria-label="Mở thanh bên">
              <PanelLeft size={18} />
            </button>
          )}
          <div className="ac-topbar-title" title={title}>{title}</div>
          {artifacts.length > 0 && !panelOpen && (
            <button type="button" className="ac-chip" onClick={() => setPanelOpen(true)}>
              <Table2 size={14} /> Bảng ({artifacts.length})
            </button>
          )}
        </header>

        {error && (
          <div className="ac-banner" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)}>Đóng</button>
          </div>
        )}

        <div className="ac-scroll">
          {isEmpty ? (
            <EmptyState onPick={send} />
          ) : (
            <div className="ac-column">
              <MessageList
                messages={messages}
                artifacts={artifacts}
                streaming={inflight}
                pendingReply={sending && messages[messages.length - 1]?.role === 'user'}
                onRegenerate={regenerate}
                onRetry={regenerate}
                onOpenArtifact={(id) => {
                  setActiveArtifact(id);
                  setPanelOpen(true);
                }}
              />
            </div>
          )}
        </div>

        <div className="ac-dock">
          <Composer busy={busy} onSend={send} autoFocusKey={activeId ?? 'new'} />
        </div>
      </main>

      {panelOpen && (
        <PanelBang
          artifacts={artifacts}
          activeId={activeArtifact}
          onSelect={setActiveArtifact}
          onClose={() => setPanelOpen(false)}
        />
      )}
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="ac-empty">
      <div className="ac-empty-mark">
        <ArtesCharacter pose="glow" size={190} label={ARTES_PERSONA.name} />
      </div>
      <p className="ac-empty-hello">{ARTES_PERSONA.greeting}</p>
      <h1>Tôi có thể giúp gì cho bạn?</h1>
      <div className="ac-suggest">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="ac-suggest-item" onClick={() => onPick(s)}>{s}</button>
        ))}
      </div>
    </div>
  );
}
