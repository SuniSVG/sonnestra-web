'use client';

import { vieneuBrowserEngine, encodeWavBlob } from '@/lib/simulate/vieneu-browser-engine';
import type { SubtitleCue } from '@/lib/localsub/types';

const SR = 48000;
/** Câu đọc dài hơn khung thời gian của nó sẽ được đọc nhanh lên, tối đa 1,6 lần. Vượt quá thì cắt. */
const MAX_SPEEDUP = 1.6;

function speedUp(s: Float32Array<ArrayBufferLike>, factor: number): Float32Array<ArrayBufferLike> {
  const outLen = Math.floor(s.length / factor);
  const out = new Float32Array(outLen) as Float32Array<ArrayBufferLike>;
  for (let i = 0; i < outLen; i++) {
    const pos = i * factor;
    const k = Math.floor(pos);
    const f = pos - k;
    const a = s[k];
    const b = s[Math.min(k + 1, s.length - 1)];
    out[i] = a + (b - a) * f;
  }
  return out;
}

/**
 * Đọc từng phụ đề (bản dịch) bằng VieNeu trong trình duyệt, rồi ghép vào một track WAV 48 kHz
 * đúng mốc thời gian của từng câu. Trả về bytes WAV để renderer FFmpeg trộn hoặc thay âm gốc.
 */
export async function buildVieNeuDubTrack(
  cues: SubtitleCue[],
  voiceId: string,
  duration: number,
  opts: { onProgress?: (done: number, total: number) => void; signal?: AbortSignal } = {},
): Promise<Uint8Array> {
  const mix = new Float32Array(Math.ceil((duration + 1) * SR));
  const ctx = new AudioContext({ sampleRate: SR });
  try {
    const items = cues.filter((c) => (c.translatedText || c.text).trim());
    for (let i = 0; i < items.length; i++) {
      if (opts.signal?.aborted) throw new Error('ABORTED');
      const cue = items[i];
      const text = (cue.translatedText || cue.text).trim();
      const url = await vieneuBrowserEngine.synthesizeSpeech(text, voiceId);
      const bytes = await (await fetch(url)).arrayBuffer();
      const decoded = await ctx.decodeAudioData(bytes);
      let samples: Float32Array<ArrayBufferLike> = decoded.getChannelData(0);

      // Khung cho phép: đến khi câu kế tiếp bắt đầu (hoặc hết câu hiện tại).
      const next = items[i + 1];
      const slot = Math.max(0.3, (next ? next.start : cue.end) - cue.start);
      const ratio = samples.length / (slot * SR);
      if (ratio > 1) samples = speedUp(samples, Math.min(ratio, MAX_SPEEDUP));

      const offset = Math.round(cue.start * SR);
      const maxLen = Math.min(samples.length, Math.floor(slot * SR), mix.length - offset);
      for (let j = 0; j < maxLen; j++) {
        mix[offset + j] = Math.max(-1, Math.min(1, mix[offset + j] + samples[j]));
      }
      opts.onProgress?.(i + 1, items.length);
    }
  } finally {
    await ctx.close().catch(() => {});
  }
  return new Uint8Array(await encodeWavBlob(mix, SR).arrayBuffer());
}
