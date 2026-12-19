'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { generateAudio, isAbortError, revokeGenerated } from '@/lib/vieneu/runtime';
import { DEFAULT_VIENEU_VOICE_ID, VIENEU_VOICES } from '@/lib/simulate/vieneu-voices';
import { toSpeechText } from '@/lib/artes-chat/speech-text';
import { ARTES_LIMITS } from '@/lib/artes-chat/limits';

/**
 * Đọc câu trả lời bằng VieNeu (chạy trong trình duyệt qua worker có sẵn của dự án).
 * Chỉ một tin được đọc tại một thời điểm. Giọng và chế độ tự đọc được nhớ trong localStorage.
 */

const VOICE_KEY = 'artes-chat:voice';
const AUTO_KEY = 'artes-chat:auto-read';

export interface SpeechState {
  messageId: string;
  phase: 'loading' | 'playing';
  /** 0..1, theo từng đoạn đang tổng hợp. */
  progress: number;
}

export function useArtesSpeech() {
  const [state, setState] = useState<SpeechState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voice, setVoiceState] = useState<string>(DEFAULT_VIENEU_VOICE_ID);
  const [autoRead, setAutoReadState] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VOICE_KEY);
      if (saved && VIENEU_VOICES.some((v) => v.id === saved)) setVoiceState(saved);
      setAutoReadState(localStorage.getItem(AUTO_KEY) === '1');
    } catch {
      /* localStorage bị chặn: dùng mặc định */
    }
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    const el = audioRef.current;
    audioRef.current = null;
    if (el) {
      el.onended = null;
      el.onerror = null;
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    if (urlRef.current) {
      revokeGenerated(urlRef.current);
      urlRef.current = null;
    }
    setState(null);
  }, []);

  useEffect(() => stop, [stop]);

  const speak = useCallback(
    async (messageId: string, markdown: string) => {
      stop();
      setError(null);
      const text = toSpeechText(markdown, ARTES_LIMITS.maxSpeechChars);
      if (!text) return;

      const ac = new AbortController();
      abortRef.current = ac;
      setState({ messageId, phase: 'loading', progress: 0 });
      try {
        const audio = await generateAudio(
          text,
          voice,
          {},
          (done, total) =>
            setState((s) => (s && s.messageId === messageId ? { ...s, progress: total ? done / total : 0 } : s)),
          ac.signal,
        );
        if (ac.signal.aborted) {
          revokeGenerated(audio.url);
          return;
        }
        urlRef.current = audio.url;
        const el = new Audio(audio.url);
        audioRef.current = el;
        el.onended = () => stop();
        el.onerror = () => {
          setError('Không phát được âm thanh.');
          stop();
        };
        setState({ messageId, phase: 'playing', progress: 1 });
        await el.play();
      } catch (err) {
        if (isAbortError(err)) return;
        setError(err instanceof Error ? err.message : 'Không tạo được giọng đọc.');
        stop();
      }
    },
    [voice, stop],
  );

  const setVoice = useCallback((id: string) => {
    setVoiceState(id);
    try {
      localStorage.setItem(VOICE_KEY, id);
    } catch {
      /* bỏ qua */
    }
  }, []);

  const setAutoRead = useCallback((on: boolean) => {
    setAutoReadState(on);
    try {
      localStorage.setItem(AUTO_KEY, on ? '1' : '0');
    } catch {
      /* bỏ qua */
    }
  }, []);

  return { state, error, speak, stop, voice, setVoice, autoRead, setAutoRead, voices: VIENEU_VOICES };
}
