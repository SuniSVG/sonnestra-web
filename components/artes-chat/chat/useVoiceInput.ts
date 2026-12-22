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

// Kiểu tối thiểu của Web Speech API (không phải trình duyệt nào cũng có sẵn trong lib của TypeScript).
interface SpeechResultLike {
  isFinal: boolean;
  length: number;
  0: { transcript: string };
}
interface SpeechEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechResultLike>;
}
interface SpeechErrorLike {
  error: string;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechEventLike) => void) | null;
  onerror: ((e: SpeechErrorLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechCtor = new () => SpeechRecognitionLike;

const SPEECH_MESSAGES: Record<string, string> = {
  'not-allowed': 'Chưa cấp quyền micro. Bấm biểu tượng ổ khóa trên thanh địa chỉ, cho phép Micro rồi thử lại.',
  'service-not-allowed': 'Trình duyệt chặn nhận diện giọng nói trên trang này. Kiểm tra quyền micro trong cài đặt trình duyệt.',
  'audio-capture': 'Không tìm thấy micro. Kiểm tra thiết bị ghi âm đã được cắm.',
  network: 'Trình duyệt không kết nối được dịch vụ nhận diện giọng nói. Kiểm tra mạng rồi thử lại.',
  'language-not-supported': 'Trình duyệt chưa hỗ trợ ngôn ngữ này để nhận diện giọng nói.',
  'no-speech': 'Không nghe thấy giọng nói. Thử nói lại gần micro hơn.',
};

function speechCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Web Speech API: trình duyệt tự nhận diện, không cần VPS. */
export function speechSupported(): boolean {
  return speechCtor() !== null;
}

/** Đường dự phòng: ghi âm rồi gửi lên VPS. */
export function voiceSupported(): boolean {
  return typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
}

function pickMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return MIME_CANDIDATES.find((c) => MediaRecorder.isTypeSupported(c));
}

/**
 * Nhận diện giọng nói. Ưu tiên Web Speech API (nhanh, không cần VPS).
 * Trình duyệt không hỗ trợ thì ghi âm rồi gửi sang /api/chat/transcribe.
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
  const speechRef = useRef<SpeechRecognitionLike | null>(null);
  const speechTextRef = useRef('');
  const speechErrorRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef(0);
  const abortedRef = useRef(false);
  const onTextRef = useRef(onText);
  const stateRef = useRef<VoiceState>('idle');

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);
  useEffect(() => {
    setSupported(voiceSupported() || speechSupported());
  }, []);

  const setVoiceState = useCallback((s: VoiceState) => {
    stateRef.current = s;
    setState(s);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const releaseMic = useCallback(() => {
    clearTimer();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, [clearTimer]);

  /** Đếm giây hiển thị; tới giới hạn thì gọi onLimit để tự dừng. */
  const startTimer = useCallback(
    (onLimit: () => void) => {
      startedRef.current = Date.now();
      setSeconds(0);
      timerRef.current = setInterval(() => {
        const s = Math.floor((Date.now() - startedRef.current) / 1000);
        setSeconds(s);
        if (s >= ARTES_LIMITS.maxVoiceSeconds) onLimit();
      }, 250);
    },
    [],
  );

  const stop = useCallback(() => {
    const sp = speechRef.current;
    if (sp) {
      sp.stop();
      return;
    }
    const rec = recRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
  }, []);

  const startSpeech = useCallback(
    (Ctor: SpeechCtor) => {
      const rec = new Ctor();
      rec.lang = locale.toLowerCase().startsWith('en') ? 'en-US' : 'vi-VN';
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      speechTextRef.current = '';
      speechErrorRef.current = false;
      abortedRef.current = false;

      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) speechTextRef.current += r[0].transcript;
        }
      };
      rec.onerror = (e) => {
        speechErrorRef.current = true;
        if (e.error === 'aborted' || abortedRef.current) return;
        setError(SPEECH_MESSAGES[e.error] ?? 'Không nhận dạng được giọng nói. Thử lại.');
      };
      rec.onend = () => {
        speechRef.current = null;
        clearTimer();
        setVoiceState('idle');
        const text = speechTextRef.current.trim();
        speechTextRef.current = '';
        if (abortedRef.current) return;
        if (text) onTextRef.current(text);
        else if (!speechErrorRef.current) setError('Không nghe rõ. Thử ghi lại gần micro hơn.');
      };

      speechRef.current = rec;
      try {
        rec.start();
      } catch {
        speechRef.current = null;
        setError('Không bật được nhận diện giọng nói. Thử lại sau.');
        return;
      }
      setVoiceState('recording');
      startTimer(() => rec.stop());
    },
    [locale, clearTimer, setVoiceState, startTimer],
  );

  const start = useCallback(async () => {
    if (stateRef.current !== 'idle') return;
    setError(null);

    const Ctor = speechCtor();
    if (Ctor) {
      startSpeech(Ctor);
      return;
    }

    if (!voiceSupported()) {
      setError('Trình duyệt này không hỗ trợ ghi âm.');
      return;
    }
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
    setVoiceState('recording');
    startTimer(stop);
  }, [locale, releaseMic, setVoiceState, startSpeech, startTimer, stop]);

  // Rời khỏi trang: dừng micro ngay, không nhận dạng đoạn dở.
  useEffect(() => {
    return () => {
      abortedRef.current = true;
      clearTimer();
      releaseMic();
      speechRef.current?.abort();
      speechRef.current = null;
      const rec = recRef.current;
      if (rec && rec.state !== 'inactive') rec.stop();
    };
  }, [clearTimer, releaseMic]);

  return { state, seconds, error, supported, start, stop, clearError: () => setError(null) };
}
