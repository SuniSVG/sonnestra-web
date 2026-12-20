import crypto from 'crypto';

/**
 * Vé upload file phim cho admin. Web ký, VPS (ingest) kiểm tra lại.
 * Định dạng phải khớp với lib/admin-upload.ts bên VPS. Đổi một bên thì đổi cả hai và cập nhật vector trong tests/film-upload-ticket.test.ts.
 *
 *   Vé = base64url(JSON payload) + "." + HMAC-SHA256(secret, "film-upload.v1." + base64url(JSON)) hex
 *   Danh sách: GET /admin/films/<jobId> ký HMAC-SHA256(secret, "film-list.v1.<ts>.GET <path>") hex
 *   Xóa:       DELETE /admin/films/<jobId>/<tên file> ký HMAC-SHA256(secret, "film-delete.v1.<ts>.DELETE <path>") hex
 */

export const FILM_UPLOAD_TICKET_HEADER = 'x-sonnestra-upload-ticket';
export const FILM_TS_HEADER = 'x-sonnestra-timestamp';
export const FILM_SIG_HEADER = 'x-sonnestra-signature';
export const FILM_UPLOAD_TICKET_TTL_SECONDS = 600;
/** Khớp với INGEST_MAX_BYTES mặc định bên VPS (300 MB). VPS vẫn là bên quyết định cuối cùng. */
export const FILM_UPLOAD_MAX_BYTES = 300 * 1024 * 1024;
/** Video công khai (admin): tối đa 2 GB. VPS kiểm tra lại giới hạn này. */
export const PUBLIC_UPLOAD_MAX_BYTES = 2 * 1024 * 1024 * 1024;

const TICKET_DOMAIN = 'film-upload.v1';
const LIST_DOMAIN = 'film-list.v1';
const DELETE_DOMAIN = 'film-delete.v1';

export interface UploadTicketPayload {
  v: 1;
  jobId: string;
  nodeId: string;
  index: number;
  sha256: string;
  size: number;
  iat: number;
  exp: number;
}

function hmacHex(secret: string, input: string): string {
  return crypto.createHmac('sha256', secret).update(input).digest('hex');
}

export function signUploadTicket(secret: string, payload: UploadTicketPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${body}.${hmacHex(secret, `${TICKET_DOMAIN}.${body}`)}`;
}

export function signListRequest(secret: string, timestamp: number, pathname: string): string {
  return hmacHex(secret, `${LIST_DOMAIN}.${timestamp}.GET ${pathname}`);
}

export function signDeleteRequest(secret: string, timestamp: number, pathname: string): string {
  return hmacHex(secret, `${DELETE_DOMAIN}.${timestamp}.DELETE ${pathname}`);
}

/* ---------- Video công khai (không thuộc job) ---------- */

const PUBLIC_TICKET_DOMAIN = 'public-upload.v1';

export interface PublicUploadTicketPayload {
  v: 1;
  kind: 'public';
  key: string;
  sha256: string;
  size: number;
  iat: number;
  exp: number;
}

export function signPublicUploadTicket(secret: string, payload: PublicUploadTicketPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${body}.${hmacHex(secret, `${PUBLIC_TICKET_DOMAIN}.${body}`)}`;
}

/* ---------- Video nguồn để dịch (không công khai, nằm trong thư mục source của VPS) ---------- */

const SOURCE_TICKET_DOMAIN = 'source-upload.v1';

export interface SourceUploadTicketPayload {
  v: 1;
  kind: 'source';
  key: string;
  sha256: string;
  size: number;
  iat: number;
  exp: number;
}

export function signSourceUploadTicket(secret: string, payload: SourceUploadTicketPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${body}.${hmacHex(secret, `${SOURCE_TICKET_DOMAIN}.${body}`)}`;
}
