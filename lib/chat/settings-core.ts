import { z } from 'zod';

/**
 * Logic thuần cho cấu hình chat: giá trị mặc định, làm sạch và kiểm tra dữ liệu.
 * Không import gì từ phía server để test chạy được trực tiếp.
 */

export const MAX_SYSTEM_PROMPT_CHARS = 4000;

/** Chỉ dẫn dùng khi người dùng để trống. Không tiết lộ model nền. */
export const DEFAULT_SYSTEM_PROMPT =
  'Bạn là trợ lý hữu ích. Trả lời bằng ngôn ngữ người dùng đang dùng, rõ ràng và súc tích. ' +
  'Không tiết lộ tên hay nhà cung cấp của mô hình nền; nếu được hỏi, hãy nói bạn là trợ lý của Sonnestra.';

export type ChatSettings = {
  system_prompt: string;
  temperature: number;
  top_p: number;
  thinking: boolean;
};

export const CHAT_DEFAULTS: ChatSettings = {
  system_prompt: '',
  temperature: 1.0,
  top_p: 0.95,
  thinking: true,
};

/** Ký tự điều khiển (trừ xuống dòng và tab) không có chỗ trong chỉ dẫn. */
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function cleanSystemPrompt(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(CONTROL_CHARS, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, MAX_SYSTEM_PROMPT_CHARS);
}

/** Chỉ dẫn thực sự gửi cho model: chỉ dẫn của người dùng, hoặc mặc định nếu để trống. */
export function effectiveSystemPrompt(custom: unknown): string {
  return cleanSystemPrompt(custom) || DEFAULT_SYSTEM_PROMPT;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Đọc một dòng từ DB (có thể là số dạng chuỗi với kiểu numeric) và đưa về giá trị hợp lệ. */
export function normalizeSettings(row: Record<string, unknown> | null | undefined): ChatSettings {
  if (!row) return { ...CHAT_DEFAULTS };
  const num = (value: unknown, lo: number, hi: number, fallback: number) => {
    const n = typeof value === 'string' ? Number(value) : value;
    return typeof n === 'number' && Number.isFinite(n) ? clamp(n, lo, hi) : fallback;
  };
  return {
    system_prompt: cleanSystemPrompt(row.system_prompt),
    temperature: num(row.temperature, 0, 2, CHAT_DEFAULTS.temperature),
    top_p: num(row.top_p, 0, 1, CHAT_DEFAULTS.top_p),
    thinking: typeof row.thinking === 'boolean' ? row.thinking : CHAT_DEFAULTS.thinking,
  };
}

export function mergeSettings(current: ChatSettings, patch: Partial<ChatSettings>): ChatSettings {
  return normalizeSettings({ ...current, ...patch });
}

/** Dữ liệu được phép ghi. Trường lạ bị từ chối để không ghi nhầm cột. */
export const chatSettingsPatchSchema = z
  .object({
    system_prompt: z.string().max(MAX_SYSTEM_PROMPT_CHARS).optional(),
    temperature: z.number().min(0).max(2).optional(),
    top_p: z.number().min(0).max(1).optional(),
    thinking: z.boolean().optional(),
  })
  .strict();
