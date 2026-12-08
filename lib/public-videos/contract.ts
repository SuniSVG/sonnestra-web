import { z } from 'zod';

/**
 * Hợp đồng dữ liệu cho tab Video công khai. Dùng chung cho API, trang và kiểm thử.
 * Không import module chỉ dùng phía server để file này chạy được trên cả trình duyệt.
 */

export const PUBLIC_VIDEO_MEDIA_PATH = '/public/';
export const COMMENT_MAX_LENGTH = 1000;
export const COMMENTS_PAGE_LIMIT = 100;
export const SEARCH_MAX_LENGTH = 100;
/** Số video mỗi trang. Trang sau tải bằng nút "Xem thêm". */
export const VIDEO_LIST_LIMIT = 24;
/** Số video tối đa đưa vào bộ xếp hạng mỗi lần. */
export const RANK_POOL_LIMIT = 500;

export const SORT_KEYS = ['for-you', 'new', 'views', 'likes'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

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

/** Tham số danh sách: sắp xếp, từ khóa tìm kiếm, vị trí trang. */
export const listQuerySchema = z.object({
  sort: z.enum(SORT_KEYS).default('for-you'),
  q: z.string().trim().max(SEARCH_MAX_LENGTH).default(''),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
});

/** Báo tiến độ xem, từ 0 (vừa bấm xem) đến 1 (xem hết). */
export const viewBodySchema = z.object({
  progress: z.coerce.number().min(0).max(1),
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
  view_count: number;
  created_at: string;
}

/** Dạng trả về cho trình duyệt. url là link đầy đủ tới VPS, không có chữ ký. */
export interface PublicVideo {
  id: string;
  title: string;
  description: string;
  url: string | null;
  durationSeconds: number | null;
  viewCount: number;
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
    viewCount: row.view_count ?? 0,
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

/** Số đếm gọn: dưới 1000 hiện đủ, từ 1000 trở lên rút gọn (1,2 N / 1.2K). */
export function formatCount(n: number, en: boolean): string {
  if (!Number.isFinite(n) || n < 1000) return String(Math.max(0, Math.floor(n || 0)));
  return new Intl.NumberFormat(en ? 'en-US' : 'vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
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
