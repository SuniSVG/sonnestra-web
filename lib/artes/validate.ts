import { z } from 'zod';
import type { AttachmentKind } from './space';
import { ARTES_MAX_ATTACHMENT_BYTES, kindFromMime, parseDataUrl } from './attachments';

/** Số lượt hội thoại gửi kèm để làm ngữ cảnh (cặp người dùng / Artes). */
export const ARTES_MAX_HISTORY = 10;
export const ARTES_MAX_MESSAGE_CHARS = 2_000;
const HARD_MAX_MESSAGE_CHARS = 4_000;
const MAX_ASSISTANT_CHARS = 120_000;

const schema = z.object({
  message: z.string().max(HARD_MAX_MESSAGE_CHARS, `Tin nhắn vượt quá ${ARTES_MAX_MESSAGE_CHARS} ký tự.`),
  history: z.array(z.tuple([z.string().max(HARD_MAX_MESSAGE_CHARS), z.string().max(MAX_ASSISTANT_CHARS)])).optional(),
  attachment: z
    .object({
      name: z.string().max(200),
      dataUrl: z.string().max(Math.ceil((ARTES_MAX_ATTACHMENT_BYTES * 4) / 3) + 100),
    })
    .nullable()
    .optional(),
});

export type ArtesHistoryTurn = [string, string];

export interface ArtesAttachment {
  name: string;
  kind: AttachmentKind;
  mime: string;
  base64: string;
}

export type ArtesBody = { message: string; history: ArtesHistoryTurn[]; attachment: ArtesAttachment | null };

export function parseArtesBody(raw: unknown): { ok: true; value: ArtesBody } | { ok: false; error: string } {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.';
    return { ok: false, error: first };
  }
  if (parsed.data.message.length > ARTES_MAX_MESSAGE_CHARS) {
    return { ok: false, error: `Tin nhắn vượt quá ${ARTES_MAX_MESSAGE_CHARS} ký tự.` };
  }
  const message = parsed.data.message.trim();

  let attachment: ArtesAttachment | null = null;
  if (parsed.data.attachment) {
    const parts = parseDataUrl(parsed.data.attachment.dataUrl);
    if (!parts) return { ok: false, error: 'Tệp đính kèm không hợp lệ hoặc vượt quá 4 MB.' };
    const kind = kindFromMime(parts.mime);
    if (!kind) return { ok: false, error: 'Loại tệp này chưa được hỗ trợ. Chỉ nhận ảnh, âm thanh hoặc video.' };
    attachment = { name: parsed.data.attachment.name, kind, mime: parts.mime, base64: parts.base64 };
  }
  if (!message && !attachment) return { ok: false, error: 'Tin nhắn không được để trống.' };

  const history = (parsed.data.history ?? []).slice(-ARTES_MAX_HISTORY);
  return { ok: true, value: { message: message || 'Hãy mô tả nội dung của tệp này.', history, attachment } };
}
