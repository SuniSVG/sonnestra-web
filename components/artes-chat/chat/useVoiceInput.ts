'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ArtesClientError } from '@/lib/artes-chat/client';
import { ARTES_LIMITS } from '@/lib/artes-chat/limits';

export type VoiceState = 'idle' | 'recording' | 'transcribing';

/** Định dạng ưu tiên khi trình duyệt hỗ trợ (Chrome/Edge: webm, Safari: mp4). */
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
/** Đoạn ghi nhỏ hơn mức này thường là im lặng hoặc bấm nhầm. */
const MIN_BYTES = 1500;

const MESSAGES: Record<string, string> = {
  voice_too_large: `Đoạn ghi quá dài. Tối đa ${ARTES_LIMITS.maxVoiceSeconds} giây.`,
  rate_limited: 'Bạn ghi âm quá nhanh. Đợi một chút rồi thử lại.',
  not_configured: 'Nhận dạng giọng nói chưa được cấu hình.',
  upstream_unavailable: 'Máy nhận dạng đang bận. Thử lại sau ít phút.',
  unauthorized: 'Bạn cần đăng nhập để dùng giọng nói.',
  bad_request: 'Không đọc được đoạn ghi âm. Thử ghi lại.',
};

export function voiceSupported(): boolean {
  return typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return MIME_CANDIDATES.find((c) => MediaRecorder.isTypeSupported(c));
}

/**
 * Ghi âm từ micro, rồi gửi sang /api/chat/transcribe để đổi thành chữ.
 * Chữ được đưa qua onText để người dùng kiểm tra trước khi gửi (không tự gửi).
 */
export function useVoiceInput(onText: (text: string) => void, locale: string) {
  const [state, setState] = useState<VoiceState>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef(0);
  const abortedRef = useRef(false);
  const onTextRef = useRef(onText);
  const stateRef = useRef<VoiceState>('idle');

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);
  useEffect(() => {
    setSupported(voiceSupported());
  }, []);

  const setVoiceState = useCallback((s: VoiceState) => {
    stateRef.current = s;
    setState(s);
  }, []);

  const releaseMic = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const stop = useCallback(() => {
    const rec = recRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
  }, []);

  const start = useCallback(async () => {
    if (stateRef.current !== 'idle') return;
    if (!voiceSupported()) {
      setError('Trình duyệt này không hỗ trợ ghi âm.');
      return;
    }
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      setError(
        name === 'NotFoundError' || name === 'OverconstrainedError'
          ? 'Không tìm thấy micro. Kiểm tra thiết bị ghi âm đã được cắm.'
          : name === 'NotReadableError' || name === 'AbortError'
            ? 'Micro đang được ứng dụng khác sử dụng. Đóng ứng dụng đó rồi thử lại.'
            : name === 'SecurityError'
              ? 'Trình duyệt chặn micro trên kết nối không an toàn. Hãy dùng HTTPS.'
              : 'Chưa cấp quyền micro. Bấm biểu tượng ổ khóa trên thanh địa chỉ, cho phép Micro rồi tải lại trang.',
      );
      return;
    }

    abortedRef.current = false;
    streamRef.current = stream;
    const mime = pickMime();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    chunksRef.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = async () => {
      releaseMic();
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || mime || 'audio/webm' });
      chunksRef.current = [];
      recRef.current = null;
      if (abortedRef.current) {
        setVoiceState('idle');
        return;
      }
      if (blob.size < MIN_BYTES) {
        setVoiceState('idle');
        setError('Ghi âm quá ngắn. Thử nói lâu hơn.');
        return;
      }
      setVoiceState('transcribing');
      try {
        const { text } = await api.transcribe(blob, locale);
        const t = text.trim();
        if (t) onTextRef.current(t);
        else setError('Không nghe rõ. Thử ghi lại gần micro hơn.');
      } catch (err) {
        const code = err instanceof ArtesClientError ? err.code : 'internal';
        setError(MESSAGES[code] ?? 'Không nhận dạng được giọng nói.');
      } finally {
        setVoiceState('idle');
      }
    };
    recRef.current = rec;
    rec.start(1000);
    startedRef.current = Date.now();
    setSeconds(0);
    setVoiceState('recording');
    timerRef.current = setInterval(() => {
      const s = Math.floor((Date.now() - startedRef.current) / 1000);
      setSeconds(s);
      if (s >= ARTES_LIMITS.maxVoiceSeconds) stop();
    }, 250);
  }, [locale, releaseMic, setVoiceState, stop]);

  // Rời khỏi trang: dừng micro ngay, không nhận dạng đoạn dở.
  useEffect(() => {
    return () => {
      abortedRef.current = true;
      releaseMic();
      const rec = recRef.current;
      if (rec && rec.state !== 'inactive') rec.stop();
    };
  }, [releaseMic]);

  return { state, seconds, error, supported, start, stop, clearError: () => setError(null) };
}
