/**
 * Tối ưu mô tả nhân vật bằng Gemini (gemini-3.5-flash) — CHỈ CHẠY TRÊN MÁY CHỦ.
 *
 * - Khoá đọc từ GEMINI_API_KEY (một hoặc nhiều khoá, ngăn cách bằng dấu phẩy hoặc xuống dòng).
 *   Không bao giờ đưa khoá ra trình duyệt và không ghi khoá vào log.
 * - Gemini chỉ viết lại PHẦN MÔ TẢ NHÂN VẬT (đặc điểm nhận dạng, chất liệu trang phục).
 *   Phần khung, nền xám, biểu cảm, ánh sáng do lib/character/neutral-prompt.ts giữ cố định,
 *   nên model không thể làm lệch chế độ trung tính.
 * - Mọi đầu ra đều qua sanitizeEnrichedDescription. Lỗi, hết quota, chưa có khoá hoặc đầu ra không đạt
 *   đều rơi về mô tả gốc của người dùng (source: 'template'), để tạo ảnh vẫn chạy.
 */
import { CHARACTER_FRAMINGS, sanitizeEnrichedDescription, type CharacterFraming } from './neutral-prompt';

export const ENHANCE_MODEL = 'gemini-3.5-flash';
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const TIMEOUT_MS = 20000;

const SYSTEM = [
  'You are a character designer writing a visual identity description for a neutral reference image used to recognise a character.',
  'Enrich the user\'s character with concrete, visible identity details: hair colour, length and style, face shape and features, skin tone, body build, clothing with fabric and colour, and accessories.',
  'Keep every detail the user gave and never replace it; add detail only.',
  'Do NOT describe the background, scenery, props in a setting, lighting, camera, or facial expression. Those are fixed elsewhere.',
  'Use only positive, visible wording. Never use the words no, not, without, avoid or never.',
  'The character is fully clothed, age-appropriate and non-sexual. Never add revealing clothing or sexualised body focus.',
  'Output ONLY the description as one plain paragraph of 40 to 90 words in English. No preface, no label, no quotation marks, no lists, no markdown.',
].join(' ');

const FRAMING_NOTE: Record<CharacterFraming, string> = {
  portrait: 'The image shows the head and shoulders only, so focus on the face, hair, neckline and upper clothing.',
  full: 'The image shows the whole body standing, so include footwear and full outfit.',
  sheet: 'The image shows the front, side and back of the same character, so include details visible from all sides (hair back, outfit back).',
};

export interface EnhanceResult {
  description: string;
  source: 'gemini' | 'template';
}

/** Danh sách khoá từ GEMINI_API_KEY, bỏ trống và trùng. */
export function geminiKeys(env: Record<string, string | undefined> = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}): string[] {
  const raw = env.GEMINI_API_KEY || '';
  return Array.from(new Set(raw.split(/[\r\n,]+/).map((k) => k.trim()).filter(Boolean)));
}

function userMessage(description: string, framing: CharacterFraming): string {
  const frame = CHARACTER_FRAMINGS.find((f) => f.value === framing);
  return [
    `Framing: ${frame ? frame.labelEn.toLowerCase() : framing}. ${FRAMING_NOTE[framing]}`,
    `Character description from the user: ${description}`,
  ].join('\n');
}

/** Gọi Gemini một lần với một khoá. Ném lỗi có thuộc tính quota khi hết hạn mức (429). */
async function callGemini(key: string, text: string, fetchImpl: typeof fetch): Promise<string> {
  const url = API + encodeURIComponent(ENHANCE_MODEL) + ':generateContent';
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens: 1024 },
    }),
    signal,
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* không phải JSON */
  }
  const cand = (data as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }> } | null)?.candidates?.[0];
  if (!res.ok) {
    const err = new Error(`Gemini HTTP ${res.status}`) as Error & { quota?: boolean };
    err.quota = res.status === 429;
    throw err;
  }
  if (!cand || cand.finishReason === 'MAX_TOKENS') throw new Error('Gemini trả lời rỗng hoặc bị cắt');
  return (cand.content?.parts ?? []).map((p) => p.text ?? '').join('');
}

/**
 * Làm giàu mô tả nhân vật. Luôn trả về một mô tả dùng được: mô tả đã làm giàu hoặc mô tả gốc.
 * fetchImpl để test; mặc định là fetch toàn cục.
 */
export async function enhanceCharacterDescription(input: {
  description: string;
  framing: CharacterFraming;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
}): Promise<EnhanceResult> {
  const original = input.description.trim();
  const fallback: EnhanceResult = { description: original, source: 'template' };
  const keys = geminiKeys(input.env);
  if (keys.length === 0) return fallback;

  const fetchImpl = input.fetchImpl ?? fetch;
  const text = userMessage(original, input.framing);

  // Xoay khoá: hết quota ở khoá này thì thử khoá kế tiếp. Lỗi khác thì dừng và dùng mô tả gốc.
  for (const key of keys) {
    try {
      const raw = await callGemini(key, text, fetchImpl);
      const clean = sanitizeEnrichedDescription(raw, original);
      return clean ? { description: clean, source: 'gemini' } : fallback;
    } catch (e) {
      const quota = !!(e as { quota?: boolean }).quota;
      // Không ghi khoá hay nội dung trả về ra log, chỉ ghi trạng thái lỗi.
      console.warn(`[character/enhance] Gemini lỗi${quota ? ' (hết quota, thử khoá khác)' : ''}: ${(e as Error).message}`);
      if (!quota) return fallback;
    }
  }
  return fallback;
}
