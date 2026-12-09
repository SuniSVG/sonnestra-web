import { z } from 'zod';

/** Số lượt hội thoại gửi kèm để làm ngữ cảnh (cặp người dùng / Artes). */
export const ARTES_MAX_HISTORY = 10;
export const ARTES_MAX_MESSAGE_CHARS = 2_000;
const HARD_MAX_MESSAGE_CHARS = 4_000;
const MAX_ASSISTANT_CHARS = 120_000;

const schema = z.object({
  message: z.string().trim().min(1, 'Tin nhắn không được để trống.').max(HARD_MAX_MESSAGE_CHARS, `Tin nhắn vượt quá ${ARTES_MAX_MESSAGE_CHARS} ký tự.`),
  history: z.array(z.tuple([z.string().max(HARD_MAX_MESSAGE_CHARS), z.string().max(MAX_ASSISTANT_CHARS)])).optional(),
});

export type ArtesHistoryTurn = [string, string];

export type ArtesBody = { message: string; history: ArtesHistoryTurn[] };

export function parseArtesBody(raw: unknown): { ok: true; value: ArtesBody } | { ok: false; error: string } {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.';
    return { ok: false, error: first };
  }
  if (parsed.data.message.length > ARTES_MAX_MESSAGE_CHARS) {
    return { ok: false, error: `Tin nhắn vượt quá ${ARTES_MAX_MESSAGE_CHARS} ký tự.` };
  }
  const history = (parsed.data.history ?? []).slice(-ARTES_MAX_HISTORY);
  return { ok: true, value: { message: parsed.data.message, history } };
}
