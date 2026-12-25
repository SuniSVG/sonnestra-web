'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Download, PanelLeft, Table2, Volume2 } from 'lucide-react';
import Sidebar from './Sidebar';
import ArtesCharacter from './ArtesCharacter';
import MessageList from './MessageList';
import Composer from './Composer';
import PanelBang from './PanelBang';
import { useArtesSpeech } from './useArtesSpeech';
import { useVieneuRuntime } from '@/components/voice/useVoiceRuntime';
import { api, ArtesClientError } from '@/lib/artes-chat/client';
import { USER_MESSAGES } from '@/lib/artes-chat/errors';
import GradioStatus from './GradioStatus';
import { isInflight, isStoppable } from '@/lib/artes-chat/status';
import { buildTranscript, transcriptFilename } from '@/lib/artes-chat/transcript';
import type { FeedbackDetails } from './FeedbackPanel';
import type { ArtifactDTO, ConversationDTO, FeedbackDTO, MessageDTO } from '@/lib/artes-chat/types';
import { ARTES_PERSONA } from '@/lib/artes-chat/persona';

/**
 * Web chỉ RENDER. Mọi nội dung hiển thị lấy từ Supabase qua API:
 * sau khi gửi, giao diện hỏi lại (poll) cho đến khi tin trợ lý không còn chờ.
 * Không giữ hội thoại trong bộ nhớ trang: tải lại vẫn thấy đủ.
 */

const BASE_PATH = '/chat/app';
const POLL_MS = 1500;
/** Khoảng cách tối đa giữa hai lần hỏi khi đang chờ trả lời lâu. */
const POLL_MAX_MS = 8000;
/** Khi tab bị ẩn thì hỏi thưa hơn nhiều (chỉ để không bỏ lỡ khi quay lại). */
const POLL_HIDDEN_MS = 30000;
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
    replacesId: null,
    createdAt: new Date().toISOString(),
  };
}

export default function ArtesChatApp({ showStatus = false }: { showStatus?: boolean }) {
  const [items, setItems] = useState<ConversationDTO[]>([]);
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [artifacts, setArtifacts] = useState<ArtifactDTO[]>([]);
  const [feedback, setFeedback] = useState<Record<string, FeedbackDTO>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeArtifact, setActiveArtifact] = useState<string | null>(null);

  const artifactCount = useRef(0);
  /** Hội thoại đang hiển thị. Dùng để bỏ kết quả đến muộn của hội thoại cũ. */
  const activeRef = useRef<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevInflight = useRef(false);

  const speech = useArtesSpeech();
  const runtime = useVieneuRuntime();

  const inflight = messages.some((m) => isInflight(m.status));
  const stoppableId = messages.find((m) => isStoppable(m.status))?.id ?? null;
  const busy = sending || inflight;

  const [quota, setQuota] = useState<{ unlimited: boolean; freeLeft: number; freePerDay: number; tokensPerChat: number } | null>(null);
  useEffect(() => {
    if (busy) return;
    api.quota().then(setQuota).catch(() => setQuota(null));
  }, [busy]);

  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  const flash = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2200);
  }, []);

  const selectConversation = (id: string | null) => {
    activeRef.current = id;
    setActiveId(id);
  };

  const refreshList = useCallback(async () => {
    try {
      const { items } = await api.list(queryRef.current);
      setItems(items);
    } catch (err) {
      setError(errMessage(err));
    }
  }, []);

  /**
   * Đọc lại hội thoại từ Supabase. Kết quả của hội thoại không còn hiển thị bị bỏ.
   * announce: khi có bảng mới xuất hiện (từ lượt đang chờ), mở panel Bảng.
   */
  const sync = useCallback(async (id: string, announce = false) => {
    const r = await api.get(id);
    if (activeRef.current !== id) return r;
    setMessages(r.messages);
    setArtifacts(r.artifacts);
    setFeedback(Object.fromEntries(r.feedback.map((f) => [f.messageId, f])));
    if (announce && r.artifacts.length > artifactCount.current) {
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
    selectConversation(id);
    setEditingId(null);
    artifactCount.current = 0;
    try {
      await sync(id);
      setError(null);
      setUrl(id);
    } catch (err) {
      if (activeRef.current !== id) return;
      setUrl(null);
      selectConversation(null);
      setMessages([]);
      setArtifacts([]);
      setFeedback({});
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
    let cancelled = false;
    let delay = POLL_MS;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = (ms: number) => {
      if (!cancelled) timer = setTimeout(tick, ms);
    };
    const tick = () => {
      if (cancelled) return;
      if (document.visibilityState === 'hidden') return schedule(POLL_HIDDEN_MS);
      sync(activeId, true)
        .catch((err) => setError(errMessage(err)))
        .finally(() => {
          delay = Math.min(Math.round(delay * 1.5), POLL_MAX_MS);
          schedule(delay);
        });
    };
    schedule(delay);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [activeId, inflight, sync]);

  // Tải lại danh sách hội thoại một lần khi lượt trả lời vừa xong (thay vì mỗi lần hỏi).
  const wasInflight = useRef(false);
  useEffect(() => {
    if (wasInflight.current && !inflight) void refreshList();
    wasInflight.current = inflight;
  }, [inflight, refreshList]);

  // Chế độ tự đọc: khi lượt trả lời vừa xong, đọc tin trợ lý cuối cùng.
  const { autoRead, speak } = speech;
  useEffect(() => {
    const was = prevInflight.current;
    prevInflight.current = inflight;
    if (!was || inflight || !autoRead) return;
    const last = [...messages].reverse().find((m) => m.role === 'assistant');
    if (last && last.status === 'complete') void speak(last.id, last.content);
  }, [inflight, messages, autoRead, speak]);

  const newChat = () => {
    speech.stop();
    selectConversation(null);
    setMessages([]);
    setArtifacts([]);
    setFeedback({});
    setEditingId(null);
    artifactCount.current = 0;
    setPanelOpen(false);
    setError(null);
    setUrl(null);
    if (window.innerWidth < 900) setSideOpen(false);
  };

  /** Gửi tin mới. Trả true khi server đã nhận; false thì giữ lại nội dung trong ô nhập. */
  const send = async (text: string, attachments: Array<{ id: string; name: string; size: number; mime: string }> = []): Promise<boolean> => {
    setError(null);
    setSending(true);
    const tmp = placeholderUser(text);
    setMessages((prev) => [...prev, tmp]);
    try {
      const r = await api.chat({
        conversationId: activeId ?? undefined,
        message: text,
        ...(attachments.length ? { attachments } : {}),
      });
      selectConversation(r.conversationId);
      setUrl(r.conversationId);
      refreshList();
      try {
        await sync(r.conversationId, true);
      } catch (err) {
        setError(errMessage(err));
      }
      return true;
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tmp.id));
      setError(errMessage(err));
      return false;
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
      await sync(activeId, true);
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setSending(false);
    }
  };

  const editAndSend = async (messageId: string, text: string) => {
    if (!activeId || busy) return;
    setError(null);
    setSending(true);
    try {
      await api.chat({ conversationId: activeId, editMessageId: messageId, message: text });
      setEditingId(null);
      await sync(activeId, true);
      refreshList();
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setSending(false);
    }
  };

  const stopMessage = async (messageId: string) => {
    try {
      await api.stop(messageId);
      if (activeId) await sync(activeId);
    } catch (err) {
      setError(errMessage(err));
    }
  };

  /** Phản hồi: rating null là bỏ đánh giá. Cập nhật lạc quan, hoàn lại nếu lỗi. */
  const rate = async (messageId: string, rating: 'like' | 'dislike' | null, details?: FeedbackDetails) => {
    const prev = feedback[messageId];
    if (rating === null) {
      setFeedback((f) => {
        const next = { ...f };
        delete next[messageId];
        return next;
      });
      try {
        await api.clearFeedback(messageId);
      } catch (err) {
        if (prev) setFeedback((f) => ({ ...f, [messageId]: prev }));
        setError(errMessage(err));
      }
      return;
    }

    const body = {
      rating,
      reasons: details?.reasons ?? [],
      comment: details?.comment ?? '',
      correctedText: details?.correctedText ?? null,
    };
    setFeedback((f) => ({
      ...f,
      [messageId]: {
        messageId,
        rating,
        reasons: body.reasons,
        comment: body.comment,
        correctedText: body.correctedText,
        updatedAt: new Date().toISOString(),
      },
    }));
    try {
      const r = await api.feedback(messageId, body);
      setFeedback((f) => ({ ...f, [messageId]: r.feedback }));
    } catch (err) {
      setFeedback((f) => {
        const next = { ...f };
        if (prev) next[messageId] = prev;
        else delete next[messageId];
        return next;
      });
      setError(errMessage(err));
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

  const copyChat = async () => {
    const text = buildTranscript(messages, { title });
    try {
      await navigator.clipboard.writeText(text);
      flash('Đã sao chép toàn bộ cuộc trò chuyện');
    } catch {
      flash('Trình duyệt không cho phép sao chép');
    }
  };

  const exportChat = () => {
    const blob = new Blob([buildTranscript(messages, { title, format: 'markdown' })], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = transcriptFilename(title, 'md');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const title = items.find((i) => i.id === activeId)?.title ?? (activeId ? 'Cuộc trò chuyện' : 'Chat mới');
  const isEmpty = messages.length === 0;
  const hasContent = messages.some((m) => m.content.trim().length > 0);
  const loadingVoice = runtime.status === 'loading' && runtime.stage !== '' ? runtime : null;
  const shownError = error ?? speech.error;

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

          <div className="ac-tools">
            {showStatus && <GradioStatus />}
            <select
              className="ac-select"
              aria-label="Giọng đọc"
              title="Giọng đọc VieNeu"
              value={speech.voice}
              onChange={(e) => speech.setVoice(e.target.value)}
            >
              {speech.voices.map((v) => (
                <option key={v.id} value={v.id}>{v.label}</option>
              ))}
            </select>
            <button
              type="button"
              className={`ac-chip${speech.autoRead ? ' ac-chip-on' : ''}`}
              aria-pressed={speech.autoRead}
              title="Tự đọc câu trả lời mới"
              onClick={() => speech.setAutoRead(!speech.autoRead)}
            >
              <Volume2 size={14} /> Tự đọc
            </button>
            {activeId && hasContent && (
              <>
                <button type="button" className="ac-chip" onClick={copyChat} title="Sao chép toàn bộ cuộc trò chuyện">
                  <Copy size={14} /> Sao chép
                </button>
                <button type="button" className="ac-chip" onClick={exportChat} title="Tải về file .md">
                  <Download size={14} /> Xuất
                </button>
              </>
            )}
            {artifacts.length > 0 && !panelOpen && (
              <button type="button" className="ac-chip" onClick={() => setPanelOpen(true)}>
                <Table2 size={14} /> Bảng ({artifacts.length})
              </button>
            )}
          </div>
        </header>

        {(shownError || loadingVoice || notice) && (
          <div className="ac-stack">
            {shownError && (
              <div className="ac-banner" role="alert">
                <span>{shownError}</span>
                <button type="button" onClick={() => { setError(null); speech.stop(); }}>Đóng</button>
              </div>
            )}
            {loadingVoice && (
              <div className="ac-notice">
                Đang tải giọng đọc VieNeu lần đầu ({loadingVoice.stage}
                {loadingVoice.total ? ` · ${Math.round((loadingVoice.loaded / loadingVoice.total) * 100)}%` : ''}). Lần sau sẽ nhanh hơn.
              </div>
            )}
            {notice && <div className="ac-notice ac-notice-ok" role="status">{notice}</div>}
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
                feedback={feedback}
                streaming={inflight}
                pendingReply={sending && messages[messages.length - 1]?.role === 'user'}
                editingId={editingId}
                speech={speech.state}
                onEditStart={setEditingId}
                onEditCancel={() => setEditingId(null)}
                onEditSubmit={editAndSend}
                onRegenerate={regenerate}
                onRetry={regenerate}
                onStop={stopMessage}
                onRate={rate}
                onSpeak={(id, text) => speech.speak(id, text)}
                onStopSpeech={speech.stop}
                onOpenArtifact={(id) => {
                  setActiveArtifact(id);
                  setPanelOpen(true);
                }}
                onSendText={send}
              />
            </div>
          )}
        </div>

        <div className="ac-dock">
          {quota && !quota.unlimited && (
            <p style={{ margin: '0 0 6px', textAlign: 'center', fontSize: 12, opacity: 0.7 }}>
              {quota.freeLeft > 0
                ? `Còn ${quota.freeLeft}/${quota.freePerDay} tin miễn phí hôm nay, sau đó ${quota.tokensPerChat} token/tin`
                : `Đã hết tin miễn phí hôm nay. Mỗi tin tốn ${quota.tokensPerChat} token`}
            </p>
          )}
          <Composer
            busy={busy}
            stoppable={!!stoppableId}
            onSend={send}
            onStop={() => stoppableId && stopMessage(stoppableId)}
            autoFocusKey={activeId ?? 'new'}
            conversationId={activeId}
          />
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

function EmptyState({ onPick }: { onPick: (text: string) => Promise<boolean> }) {
  return (
    <div className="ac-empty">
      <div className="ac-empty-mark">
        <ArtesCharacter pose="glow" size={190} label={ARTES_PERSONA.name} />
      </div>
      <p className="ac-empty-hello">{ARTES_PERSONA.greeting}</p>
      <h1>Tôi có thể giúp gì cho bạn?</h1>
      <div className="ac-suggest">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="ac-suggest-item" onClick={() => void onPick(s)}>{s}</button>
        ))}
      </div>
    </div>
  );
}
