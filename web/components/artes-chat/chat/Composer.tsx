'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp, Mic, Paperclip, Square, X } from 'lucide-react';
import { ARTES_LIMITS } from '@/lib/artes-chat/limits';
import { DOCUMENT_ACCEPT, DOCUMENT_MAX_BYTES, DOCUMENT_MAX_FILES, isAllowedDocument, type DocumentAttachment } from '@/lib/artes-chat/documents';
import { uploadDocument } from '@/lib/artes-chat/client';
import { clearDraft, draftKey, loadDraft, saveDraft } from '@/lib/artes-chat/draft';
import { useVoiceInput } from './useVoiceInput';

interface Props {
  busy: boolean;
  /** Có tin đang sinh: nút gửi đổi thành nút dừng. */
  stoppable?: boolean;
  disabled?: boolean;
  /** Trả true khi gửi thành công. Khi false, nội dung được giữ lại trong ô nhập. */
  onSend: (text: string, attachments: DocumentAttachment[]) => Promise<boolean>;
  onStop?: () => void;
  autoFocusKey?: string | null;
  /** Khóa nháp theo cuộc trò chuyện (conversation id, hoặc null cho chat mới). */
  conversationId?: string | null;
}

const MAX = ARTES_LIMITS.maxMessageChars;

const storageOrNull = (): Storage | null => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
};

export default function Composer({ busy, stoppable = false, disabled, onSend, onStop, autoFocusKey, conversationId }: Props) {
  const key = draftKey(conversationId);
  // Không đọc localStorage khi render: server không có nó, sẽ lệch với client (React #418).
  // Nháp được nạp sau khi mount, trong effect bên dưới.
  const [value, setValue] = useState('');
  const [sending, setSending] = useState(false);
  const [docs, setDocs] = useState<DocumentAttachment[]>([]);
  const [docBusy, setDocBusy] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  // Khi đổi cuộc trò chuyện: nạp nháp của cuộc đó (không ghi đè nháp cũ, vì ghi chỉ xảy ra khi người dùng gõ).
  const keyRef = useRef<string | null>(null);
  useEffect(() => {
    if (keyRef.current === key) return;
    keyRef.current = key;
    setValue(loadDraft(storageOrNull(), key));
  }, [key]);

  // Tự co giãn theo nội dung, tối đa ~200px.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  useEffect(() => {
    ref.current?.focus();
  }, [autoFocusKey]);

  const trimmed = value.trim();
  const canSend = (trimmed.length > 0 || docs.length > 0) && !busy && !sending && !disabled && !docBusy;

  const submit = async () => {
    if (!canSend) return;
    const text = trimmed;
    const sentKey = key;
    const sentDocs = docs;
    // Xóa ô nhập ngay khi gửi (không chờ server), để không gửi lại nhầm và thấy phản hồi tức thì.
    setValue('');
    clearDraft(storageOrNull(), sentKey);
    setSending(true);
    try {
      const ok = await onSend(text || 'Tóm tắt tài liệu đính kèm.', sentDocs);
      if (!ok) {
        // Gửi lỗi: trả lại nội dung và lưu nháp, nhưng không ghi đè nếu người dùng đã gõ tiếp.
        saveDraft(storageOrNull(), sentKey, text);
        if (keyRef.current === sentKey) setValue((v) => (v.trim() === '' ? text : v));
      } else {
        setDocs((cur) => (cur === sentDocs ? [] : cur));
      }
    } finally {
      setSending(false);
    }
  };

  const pickFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setDocError(null);
    const files = Array.from(list);
    if (docs.length + files.length > DOCUMENT_MAX_FILES) {
      setDocError(`Tối đa ${DOCUMENT_MAX_FILES} tài liệu mỗi tin.`);
      return;
    }
    for (const f of files) {
      if (!isAllowedDocument(f.name)) return setDocError(`Chưa hỗ trợ định dạng: ${f.name}`);
      if (f.size > DOCUMENT_MAX_BYTES) return setDocError(`${f.name} vượt quá 5 MB.`);
    }
    setDocBusy(true);
    try {
      const uploaded: DocumentAttachment[] = [];
      for (const f of files) uploaded.push(await uploadDocument(f));
      setDocs((cur) => [...cur, ...uploaded]);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Không tải được tài liệu.');
    } finally {
      setDocBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onChangeText = (text: string) => {
    setValue(text);
    saveDraft(storageOrNull(), key, text);
  };

  // Giọng nói đã nhận dạng: nối vào cuối nội dung hiện có, người dùng kiểm tra rồi mới gửi.
  const appendVoiceText = (text: string) => {
    setValue((prev) => {
      const base = prev.replace(/\s+$/, '');
      const next = (base ? `${base} ${text}` : text).slice(0, MAX);
      saveDraft(storageOrNull(), key, next);
      return next;
    });
  };
  // navigator chỉ có ở trình duyệt: đọc trong effect để không lệch với server.
  const [locale, setLocale] = useState('vi');
  useEffect(() => {
    setLocale(navigator.language);
  }, []);
  const voice = useVoiceInput(appendVoiceText, locale);

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Bỏ qua Enter đang trong lúc gõ dấu tiếng Việt (IME), tránh gửi nhầm.
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  };

  const count = value.length;
  const hint = voice.error
    ? voice.error
    : voice.state === 'recording'
      ? `Đang ghi · ${voice.seconds}s / ${ARTES_LIMITS.maxVoiceSeconds}s · bấm ■ để dừng`
      : voice.state === 'transcribing'
        ? 'Đang nhận dạng giọng nói…'
        : count > MAX * 0.8
          ? `${count}/${MAX}`
          : value.trim() && !busy
            ? 'Nháp được lưu trên trình duyệt · Enter để gửi'
            : 'Enter để gửi · Shift + Enter để xuống dòng';
  const micDisabled = voice.state === 'transcribing' || (voice.state !== 'recording' && (busy || !!disabled));

  return (
    <div className="ac-composer-wrap">
      {(docs.length > 0 || docBusy || docError) && (
        <div className="ac-docs" role="list">
          {docs.map((d) => (
            <span key={d.id} className="ac-doc-chip" role="listitem">
              {d.name}
              <button type="button" onClick={() => setDocs((cur) => cur.filter((x) => x.id !== d.id))} aria-label={`Bỏ ${d.name}`}>
                <X size={12} />
              </button>
            </span>
          ))}
          {docBusy && <span className="ac-muted">Đang tải tài liệu…</span>}
          {docError && <span className="ac-voice-error" role="alert">{docError}</span>}
        </div>
      )}
      <input ref={fileRef} type="file" hidden multiple accept={DOCUMENT_ACCEPT} onChange={(e) => void pickFiles(e.target.files)} />
      <form className="ac-composer" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <textarea
          ref={ref}
          rows={1}
          value={value}
          maxLength={MAX}
          placeholder={busy ? 'Artes đang trả lời câu trước…' : 'Nhắn cho Artes'}
          aria-label="Nhập tin nhắn"
          onChange={(e) => onChangeText(e.target.value)}
          onKeyDown={onKey}
          disabled={disabled}
        />
        <div className="ac-composer-bar">
          <span
            className={`ac-hint${count > MAX * 0.8 ? ' ac-count-warn' : ''}${voice.error ? ' ac-voice-error' : ''}`}
            role={voice.error ? 'alert' : undefined}
            onClick={voice.error ? voice.clearError : undefined}
          >
            {hint}
          </span>
          {!stoppable && (
            <button
              type="button"
              className="ac-mic"
              onClick={() => fileRef.current?.click()}
              disabled={busy || !!disabled || docBusy || docs.length >= DOCUMENT_MAX_FILES}
              aria-label="Đính kèm tài liệu"
              title="Đính kèm tài liệu (txt, md, pdf, csv, mã nguồn), tối đa 5 MB"
            >
              <Paperclip size={16} />
            </button>
          )}
          {voice.supported && !stoppable && (
            <button
              type="button"
              className={`ac-mic${voice.state === 'recording' ? ' ac-mic-on' : ''}`}
              onClick={voice.state === 'recording' ? voice.stop : () => void voice.start()}
              disabled={micDisabled}
              aria-label={voice.state === 'recording' ? 'Dừng ghi âm' : 'Ghi âm giọng nói'}
              title={voice.state === 'recording' ? 'Dừng ghi âm' : 'Ghi âm giọng nói (tiếng Việt)'}
              aria-pressed={voice.state === 'recording'}
            >
              {voice.state === 'recording' ? <Square size={12} /> : <Mic size={16} />}
            </button>
          )}
          {stoppable && onStop ? (
            <button type="button" className="ac-send ac-send-stop" onClick={onStop} aria-label="Dừng trả lời" title="Dừng trả lời">
              <Square size={14} />
            </button>
          ) : (
            <button type="submit" className="ac-send" disabled={!canSend} aria-label="Gửi" title="Gửi (Enter)">
              <ArrowUp size={18} />
            </button>
          )}
        </div>
      </form>
      <p className="ac-foot">
        Artes có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng. Cuộc trò chuyện và phản hồi được lưu để cải thiện Artes.
      </p>
    </div>
  );
}
