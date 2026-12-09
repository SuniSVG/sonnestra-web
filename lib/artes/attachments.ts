/** Tệp đính kèm: ảnh, âm thanh, video. Giới hạn kích thước vì dữ liệu đi qua JSON trên Netlify. */
import type { AttachmentKind } from './space';

export const ARTES_MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;

export const ATTACHMENT_MIME: Record<AttachmentKind, string[]> = {
  image: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
  audio: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/mp4', 'audio/webm', 'audio/x-m4a'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
};

export function kindFromMime(mime: string): AttachmentKind | null {
  for (const kind of Object.keys(ATTACHMENT_MIME) as AttachmentKind[]) {
    if (ATTACHMENT_MIME[kind].includes(mime)) return kind;
  }
  return null;
}

/** Tách data URL dạng data:<mime>;base64,<dữ liệu>. Trả về null nếu sai định dạng hoặc quá lớn. */
export function parseDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  const m = /^data:([^;,]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return null;
  const base64 = m[2];
  const bytes = Math.floor((base64.length * 3) / 4);
  if (bytes > ARTES_MAX_ATTACHMENT_BYTES) return null;
  return { mime: m[1], base64 };
}
