'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp } from 'lucide-react';
import { ARTES_LIMITS } from '@/lib/artes-chat/limits';

interface Props {
  busy: boolean;
  disabled?: boolean;
  onSend: (text: string) => void;
  autoFocusKey?: string | null;
}

const MAX = ARTES_LIMITS.maxMessageChars;

export default function Composer({ busy, disabled, onSend, autoFocusKey }: Props) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);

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
  const canSend = trimmed.length > 0 && !busy && !disabled;

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setValue('');
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Bỏ qua Enter đang trong lúc gõ dấu tiếng Việt (IME), tránh gửi nhầm.
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const count = value.length;

  return (
    <div className="ac-composer-wrap">
      <form className="ac-composer" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <textarea
          ref={ref}
          rows={1}
          value={value}
          maxLength={MAX}
          placeholder={busy ? 'Artes đang trả lời câu trước…' : 'Nhắn cho Artes'}
          aria-label="Nhập tin nhắn"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKey}
          disabled={disabled}
        />
        <div className="ac-composer-bar">
          <span className={`ac-hint${count > MAX * 0.8 ? ' ac-count-warn' : ''}`}>
            {count > MAX * 0.8 ? `${count}/${MAX}` : 'Enter để gửi · Shift + Enter để xuống dòng'}
          </span>
          <button type="submit" className="ac-send" disabled={!canSend} aria-label="Gửi" title="Gửi (Enter)">
            <ArrowUp size={18} />
          </button>
        </div>
      </form>
      <p className="ac-foot">Artes có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng.</p>
    </div>
  );
}
