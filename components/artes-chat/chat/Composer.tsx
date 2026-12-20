'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp, Mic, Square } from 'lucide-react';
import { ARTES_LIMITS } from '@/lib/artes-chat/limits';
import { clearDraft, draftKey, loadDraft, saveDraft } from '@/lib/artes-chat/draft';
import { useVoiceInput } from './useVoiceInput';

interface Props {
  busy: boolean;
  /** Có tin đang sinh: nút gửi đổi thành nút dừng. */
  stoppable?: boolean;
  disabled?: boolean;
  /** Trả true khi gửi thành công. Khi false, nội dung được giữ lại trong ô nhập. */
  onSend: (text: string) => Promise<boolean>;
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
  const [value, setValue] = useState(() => loadDraft(storageOrNull(), key));
  const [sending, setSending] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  // Khi đổi cuộc trò chuyện: nạp nháp của cuộc đó (không ghi đè nháp cũ, vì ghi chỉ xảy ra khi người dùng gõ).
  const keyRef = useRef(key);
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
  const canSend = trimmed.length > 0 && !busy && !sending && !disabled;

  const submit = async () => {
    if (!canSend) return;
    const text = trimmed;
    const sentKey = key;
    // Xóa ô nhập ngay khi gửi (không chờ server), để không gửi lại nhầm và thấy phản hồi tức thì.
    setValue('');
    clearDraft(storageOrNull(), sentKey);
    setSending(true);
    try {
      const ok = await onSend(text);
      if (!ok) {
        // Gửi lỗi: trả lại nội dung và lưu nháp, nhưng không ghi đè nếu người dùng đã gõ tiếp.
        saveDraft(storageOrNull(), sentKey, text);
        if (keyRef.current === sentKey) setValue((v) => (v.trim() === '' ? text : v));
      }
    } finally {
      setSending(false);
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
  const locale = typeof navigator !== 'undefined' ? navigator.language : 'vi';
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
