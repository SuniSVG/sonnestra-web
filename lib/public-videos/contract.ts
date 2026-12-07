import { z } from 'zod';

/**
 * Hợp đồng dữ liệu cho tab Video công khai. Dùng chung cho API, trang và kiểm thử.
 * Không import module chỉ dùng phía server để file này chạy được trên cả trình duyệt.
 */

export const PUBLIC_VIDEO_MEDIA_PATH = '/public/';
export const COMMENT_MAX_LENGTH = 1000;
export const COMMENTS_PAGE_LIMIT = 100;
export const VIDEO_LIST_LIMIT = 48;

export const uuidSchema = z.string().uuid();

export const commentBodySchema = z.object({
  body: z
    .string()
    .transform((s) => s.trim())
    .pipe(
      z
        .string()
        .min(1, 'Bình luận không được để trống')
        .max(COMMENT_MAX_LENGTH, `Bình luận tối đa ${COMMENT_MAX_LENGTH} ký tự`)
    ),
});

/** Dòng video như lưu trong bảng public_videos. */
export interface PublicVideoRow {
  id: string;
  title: string;
  description: string;
  storage_key: string;
  duration_seconds: number | null;
  like_count: number;
  comment_count: number;
  created_at: string;
}

/** Dạng trả về cho trình duyệt. url là link đầy đủ tới VPS, không có chữ ký. */
export interface PublicVideo {
  id: string;
  title: string;
  description: string;
  url: string | null;
  durationSeconds: number | null;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  liked: boolean;
}

export interface PublicVideoComment {
  id: string;
  body: string;
  authorName: string;
  createdAt: string;
  mine: boolean;
}

/**
 * Ghép link đầy đủ tới file trên VPS: <MEDIA_BASE_URL>/public/<storage_key>.
 * Trả về null nếu chưa cấu hình MEDIA_BASE_URL, để trang hiện thông báo thay vì link hỏng.
 */
export function buildPublicVideoUrl(storageKey: string, mediaBase: string | undefined): string | null {
  if (!mediaBase) return null;
  const base = mediaBase.replace(/\/+$/, '');
  return `${base}${PUBLIC_VIDEO_MEDIA_PATH}${encodeURIComponent(storageKey)}`;
}

export function toPublicVideo(row: PublicVideoRow, liked: boolean, mediaBase: string | undefined): PublicVideo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    url: buildPublicVideoUrl(row.storage_key, mediaBase),
    durationSeconds: row.duration_seconds,
    likeCount: row.like_count,
    commentCount: row.comment_count,
    createdAt: row.created_at,
    liked,
  };
}

/** Tên hiển thị của người bình luận. Không bao giờ lộ email. */
export function commentAuthorName(displayName: string | null | undefined): string {
  const name = (displayName ?? '').trim();
  return name.length > 0 ? name : 'Người dùng';
}

/** Thời lượng dạng m:ss hoặc h:mm:ss. Trả về chuỗi rỗng nếu chưa biết. */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '';
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Lấy thông điệp lỗi từ phản hồi API có dạng { error: { message } }. */
export async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string } };
    return data.error?.message || fallback;
  } catch {
    return fallback;
  }
}
