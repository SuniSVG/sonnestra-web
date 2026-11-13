'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Volume2, AlertTriangle, Square } from 'lucide-react';
import { generateAudio, downloadGenerated, revokeGenerated, isAbortError, type GeneratedAudio } from '@/lib/vieneu/runtime';
import { listVoices, resolveVoiceId, GENDER_LABEL } from '@/lib/vieneu/voices';
import { MAX_TEXT_CHARS } from '@/lib/vieneu/constants';
import { useVoiceCatalog, useVieneuRuntime } from '@/components/voice/useVoiceRuntime';

/** Giới hạn riêng cho node: ngắn hơn trang /voice để một lần tạo nhanh và dễ kiểm soát. */
const NODE_MAX_CHARS = 300;

/**
 * Nội dung node "Giọng VieNeu" trên canvas lookbook. Văn bản và giọng được lưu
 * vào bố cục; file âm thanh chỉ nằm trong bộ nhớ của tab hiện tại.
 */
export default function VoiceNodeBody({
  text,
  voiceId,
  onChange,
}: {
  text: string;
  voiceId: string;
  onChange: (patch: { text?: string; voiceId?: string }) => void;
}) {
  const { catalog, error: catalogError } = useVoiceCatalog();
  const runtime = useVieneuRuntime();
  const voices = useMemo(() => (catalog ? listVoices(catalog) : []), [catalog]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audio, setAudio] = useState<GeneratedAudio | null>(null);
  const audioRef = useRef<GeneratedAudio | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    audioRef.current = audio;
  }, [audio]);
  // Node bị xoá khỏi canvas khi đang tạo: huỷ yêu cầu và giải phóng file đang giữ.
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      revokeGenerated(audioRef.current?.url);
    },
    [],
  );

  const effectiveVoice = catalog ? resolveVoiceId(voiceId, catalog) : voiceId;
  const trimmed = text.trim();
  const canRun = !busy && trimmed.length > 0 && text.length <= NODE_MAX_CHARS && !!catalog;

  const run = async () => {
    if (!canRun) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setBusy(true);
    setError(null);
    try {
      const result = await generateAudio(trimmed, effectiveVoice, {}, undefined, controller.signal);
      if (controller.signal.aborted) {
        revokeGenerated(result.url);
        return;
      }
      revokeGenerated(audioRef.current?.url);
      setAudio(result);
    } catch (e) {
      if (!isAbortError(e)) setError(e instanceof Error ? e.message : 'Không tạo được giọng');
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
    }
  };

  const stop = () => controllerRef.current?.abort();

  const download = () => {
    if (!audio) return;
    downloadGenerated(audio, `vieneu-${effectiveVoice.replace(/\s+/g, '_')}`);
  };

  return (
    <div className="p-3 space-y-2" onPointerDown={(e) => e.stopPropagation()}>
      <textarea
        value={text}
        maxLength={NODE_MAX_CHARS}
        disabled={busy}
        onChange={(e) => onChange({ text: e.target.value })}
        placeholder="Nhập lời đọc tiếng Việt…"
        className="w-full h-20 resize-none select-text rounded-lg bg-[#0A1020] border border-[#26324D] p-2.5 text-xs leading-relaxed placeholder:text-[#475569] focus:outline-none focus:border-[#A3E635] focus:ring-2 focus:ring-[#A3E635]/20"
      />
      <select
        value={effectiveVoice}
        disabled={busy || !catalog}
        onChange={(e) => onChange({ voiceId: e.target.value })}
        aria-label="Chọn giọng"
        className="w-full rounded-lg bg-[#0A1020] border border-[#26324D] p-2 text-xs focus:outline-none focus:border-[#A3E635]"
      >
        {voices.map((v) => (
          <option key={v.id} value={v.id}>
            {v.id} · {GENDER_LABEL[v.gender]} · {v.region}
          </option>
        ))}
      </select>
      <div className="flex items-center justify-between text-[10px] text-[#64748B]">
        <span>{catalogError ? 'Không tải được giọng' : runtime.status === 'loading' ? 'Đang tải model…' : 'Chạy trên trình duyệt'}</span>
        <span>
          {text.length}/{NODE_MAX_CHARS}
        </span>
      </div>
      <button
        type="button"
        onClick={busy ? stop : run}
        disabled={busy ? false : !canRun}
        className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg text-[#0B1220] text-xs font-bold py-2 disabled:opacity-40 ${
          busy ? 'bg-[#F87171]' : 'bg-[#A3E635]'
        }`}
      >
        {busy ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
        {busy ? 'Dừng' : audio ? 'Tạo lại' : 'Tạo giọng'}
      </button>
      {error && (
        <p className="flex gap-1.5 text-[11px] text-[#FCA5A5]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {error}
        </p>
      )}
      {audio && (
        <div className="space-y-1.5">
          <audio controls src={audio.url} className="w-full h-8" />
          <div className="flex items-center justify-between text-[10px] text-[#94A3B8]">
            <span>{audio.seconds.toFixed(1)} giây · WAV 48 kHz</span>
            <button type="button" onClick={download} className="inline-flex items-center gap-1 text-[#F8FAFC] hover:text-[#A3E635]">
              <Download className="w-3 h-3" /> Tải
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
