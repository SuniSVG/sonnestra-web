'use client';

import { Client, handle_file } from '@gradio/client';
import type { RawWhisperChunk } from '@/lib/localsub/hallucination-filter';
import {
  asrText,
  encodeWav16,
  mapPool,
  speechSegments,
  stripThink,
  withRetry,
} from './pure';

/**
 * Gọi hai Space Qwen từ trình duyệt bằng @gradio/client. Hai Space này công khai, không cần khóa.
 *  - Nhận dạng: Qwen/Qwen3-ASR-Demo, endpoint /asr_inference (cắt đoạn theo khoảng lặng, mốc từ ranh giới đoạn).
 *  - Dịch: Qwen/Qwen3.5-Omni-Offline-Demo, endpoint /chat_predict (chỉ văn bản, cùng space với mục chat).
 */
export const QWEN_ASR_SPACE = 'Qwen/Qwen3-ASR-Demo';
export const QWEN_OMNI_SPACE = 'Qwen/Qwen3.5-Omni-Offline-Demo';

const clientCache = new Map<string, Promise<any>>();

/** Dùng chung một kết nối cho mỗi Space. Lỗi kết nối thì xóa cache để lần sau thử lại. */
function spaceClient(space: string): Promise<any> {
  let p = clientCache.get(space);
  if (!p) {
    p = Client.connect(space).catch((e) => {
      clientCache.delete(space);
      throw e;
    });
    clientCache.set(space, p);
  }
  return p;
}

export interface QwenTranscribeResult {
  chunks: RawWhisperChunk[];
  detectedLanguage: string;
}

/**
 * Nhận dạng toàn bộ PCM 16 kHz mono. Đoạn im lặng bị bỏ qua. Mỗi đoạn được thử lại khi lỗi tạm.
 * Trả về chunk theo định dạng RawWhisperChunk để đi tiếp vào filterAndBuildCues như trước.
 */
export async function qwenTranscribe(
  pcm: Float32Array,
  duration: number,
  opts: { language: string; onProgress?: (pct: number) => void; signal?: AbortSignal },
): Promise<QwenTranscribeResult> {
  const spans = speechSegments(pcm, duration);
  let done = 0;
  // 3 đoạn song song: nhanh hơn mà ít bị Space công khai giới hạn.
  const results = await mapPool(spans, 3, async (span, i) => {
    if (opts.signal?.aborted) throw new Error('ABORTED');
    const s = Math.floor(span.start * 16000);
    const e = Math.min(pcm.length, Math.ceil(span.end * 16000));
    const wav = encodeWav16(pcm.subarray(s, e), 16000);
    // File có tên và đuôi .wav, để Space nhận đúng kiểu file (Blob trơn bị gửi với tên "blob").
    const file = new File([wav as BlobPart], `segment-${i}.wav`, { type: 'audio/wav' });
    const res: any = await withRetry(
      async () => {
        if (opts.signal?.aborted) throw new Error('ABORTED');
        const client = await spaceClient(QWEN_ASR_SPACE);
        return client.predict('/asr_inference', {
          audio_file: handle_file(file),
          context: '',
          language: opts.language,
          enable_itn: false,
        });
      },
      { tries: 4 },
    );
    opts.onProgress?.(Math.round((++done / spans.length) * 100));
    return asrText(Array.isArray(res?.data) ? res.data : []);
  });

  const chunks: RawWhisperChunk[] = [];
  results.forEach((r, i) => {
    if (r.text) chunks.push({ timestamp: [spans[i].start, spans[i].end], text: r.text });
  });
  return { chunks, detectedLanguage: results.find((r) => r.language)?.language ?? '' };
}

/** Gửi một lượt văn bản đến Qwen3.5-Omni và trả về phần trả lời (đã bỏ <think>). */
export async function qwenChat(o: { system: string; prompt: string; temperature?: number; signal?: AbortSignal }): Promise<string> {
  if (o.signal?.aborted) throw new Error('ABORTED');
  const result: any = await withRetry(async () => {
    const client = await spaceClient(QWEN_OMNI_SPACE);
    return client.predict('/chat_predict', {
      text: o.prompt,
      audio: null,
      image: null,
      video: null,
      history: [],
      system_prompt: o.system,
      temperature: o.temperature ?? 0.2,
      top_p: 0.8,
      top_k: 20,
    });
  });
  const raw = typeof result?.data?.[0] === 'string' ? result.data[0] : '';
  const text = stripThink(raw);
  if (!text) throw new Error('Qwen3.5-Omni trả về nội dung rỗng');
  return text;
}
