import type { SubtitleTranslatorProvider } from './types';
import { translateLines } from '../qwen/pure';
import { qwenChat } from '../qwen/client';
import { transformersNllbTranslator } from './transformers-translator';

const SYSTEM = 'Bạn là biên dịch viên phụ đề. Chỉ trả về mảng JSON đúng yêu cầu.';

/**
 * Bộ dịch Qwen3.5-Omni (Space công khai) là bộ dịch chính: dịch theo lô kèm ngữ cảnh,
 * giữ xưng hô và tên Hán Việt tốt hơn bộ dịch chạy trong trình duyệt.
 * Nếu Space lỗi kéo dài (ví dụ 429 hoặc Space ngừng), tự chuyển sang NLLB-200 chạy trong trình duyệt
 * để video không hỏng. Không chuyển khi người dùng hủy hoặc khi nguồn là "auto" (NLLB cần mã ngôn ngữ cụ thể).
 */
export const qwenOmniTranslator: SubtitleTranslatorProvider = {
  id: 'qwen-omni',
  name: 'Qwen3.5-Omni (Hugging Face Space)',
  shortLabel: 'Qwen3.5-Omni',
  description: 'Dịch cả lô câu bằng Qwen3.5-Omni qua Hugging Face Space công khai. Cần mạng. Tự chuyển sang NLLB-200 trong trình duyệt nếu Space lỗi.',
  modeLabel: 'Online · Qwen3.5-Omni',
  isOffline: false,
  async isAvailable() {
    return typeof navigator === 'undefined' ? true : navigator.onLine;
  },
  async translateBatch(texts, ctx) {
    if (ctx.sourceLang === ctx.targetLang) return [...texts];
    try {
      return await translateLines(
        texts,
        ctx.sourceLang,
        ctx.targetLang,
        (prompt) => qwenChat({ system: SYSTEM, prompt, signal: ctx.signal }),
        ctx.onProgress,
        (index, text) => console.warn(`[localsub] Câu ${index + 1} không dịch được, giữ nguyên: ${text}`),
      );
    } catch (e) {
      const aborted = ctx.signal?.aborted || (e instanceof Error && e.message === 'ABORTED');
      if (aborted || ctx.sourceLang === 'auto') throw e;
      ctx.onProgress?.(0, texts.length, 'Qwen đang lỗi, chuyển sang NLLB-200 trong trình duyệt...');
      return transformersNllbTranslator.translateBatch(texts, ctx);
    }
  },
};
