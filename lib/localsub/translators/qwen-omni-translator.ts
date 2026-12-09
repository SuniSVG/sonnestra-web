import type { SubtitleTranslatorProvider } from './types';
import { buildTranslationPrompt, chunkForTranslation, parseTranslationReply, TranslationParseError } from '../qwen/pure';
import { withRetry } from '../qwen/pure';
import { qwenChat } from '../qwen/client';

const SYSTEM = 'Bạn là biên dịch viên phụ đề. Chỉ trả về mảng JSON đúng yêu cầu.';
const PARSE_ATTEMPTS = 3;

/**
 * Bộ dịch Qwen3.5-Omni (Space công khai). Dịch theo lô, mỗi lô được thử lại khi JSON hỏng hoặc thiếu id,
 * và được thử lại khi Space lỗi tạm. Không ghép phụ đề thiếu câu.
 */
export const qwenOmniTranslator: SubtitleTranslatorProvider = {
  id: 'qwen-omni',
  name: 'Qwen3.5-Omni (Hugging Face Space)',
  shortLabel: 'Qwen3.5-Omni',
  description: 'Dịch cả lô câu bằng Qwen3.5-Omni qua Hugging Face Space công khai. Cần mạng.',
  modeLabel: 'Online · Qwen3.5-Omni',
  isOffline: false,
  async isAvailable() {
    return typeof navigator === 'undefined' ? true : navigator.onLine;
  },
  async translateBatch(texts, ctx) {
    if (ctx.sourceLang === ctx.targetLang) return [...texts];
    const chunks = chunkForTranslation(texts);
    const out: string[] = new Array(texts.length);
    let done = 0;
    for (const chunk of chunks) {
      if (ctx.signal?.aborted) throw new Error('ABORTED');
      const ids = chunk.map((l) => l.id);
      let map: Map<number, string> | null = null;
      let lastErr = '';
      for (let attempt = 1; attempt <= PARSE_ATTEMPTS && !map; attempt++) {
        try {
          const reply = await withRetry(() =>
            qwenChat({
              system: SYSTEM,
              prompt: buildTranslationPrompt(chunk, ctx.sourceLang, ctx.targetLang),
              signal: ctx.signal,
            }),
          );
          map = parseTranslationReply(reply, ids);
        } catch (e) {
          if (!(e instanceof TranslationParseError)) throw e;
          lastErr = e.message;
        }
      }
      if (!map) throw new Error(`Dịch lô thất bại sau ${PARSE_ATTEMPTS} lần: ${lastErr}`);
      for (const l of chunk) {
        out[l.id - 1] = map.get(l.id)!;
        done++;
      }
      ctx.onProgress?.(done, texts.length);
    }
    return out;
  },
};
