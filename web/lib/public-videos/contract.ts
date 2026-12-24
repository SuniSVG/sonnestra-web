import { z } from 'zod';
import type { Locale } from '@/lib/i18n/config';

/**
 * Hợp đồng dữ liệu cho tab Video công khai. Dùng chung cho API, trang và kiểm thử.
 * Không import module chỉ dùng phía server để file này chạy được trên cả trình duyệt.
 */

export const PUBLIC_VIDEO_MEDIA_PATH = '/public/';
/** Bucket công khai trên Supabase Storage chứa ảnh bìa video (migration 037). */
export const PUBLIC_VIDEO_THUMB_BUCKET = 'public-video-thumbs';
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
  /** Tên file ảnh bìa trong bucket public-video-thumbs. Null với video cũ chưa có ảnh bìa. */
  thumbnail_path?: string | null;
}

/** Dạng trả về cho trình duyệt. url là link đầy đủ tới VPS, không có chữ ký. */
export interface PublicVideo {
  id: string;
  title: string;
  description: string;
  url: string | null;
  /** Link ảnh bìa công khai, null nếu video chưa có ảnh bìa. */
  thumbnailUrl: string | null;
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

/** Link công khai của ảnh bìa: <SUPABASE_URL>/storage/v1/object/public/public-video-thumbs/<path>. */
export function buildThumbnailUrl(path: string | null | undefined, supabaseUrl: string | undefined): string | null {
  if (!path || !supabaseUrl) return null;
  const base = supabaseUrl.replace(/\/+$/, '');
  return `${base}/storage/v1/object/public/${PUBLIC_VIDEO_THUMB_BUCKET}/${encodeURIComponent(path)}`;
}

export function toPublicVideo(
  row: PublicVideoRow,
  liked: boolean,
  mediaBase: string | undefined,
  supabaseUrl?: string
): PublicVideo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    url: buildPublicVideoUrl(row.storage_key, mediaBase),
    thumbnailUrl: buildThumbnailUrl(row.thumbnail_path, supabaseUrl),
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
const INTL_LOCALE: Record<Locale, string> = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN' };

export function formatCount(n: number, locale: Locale): string {
  if (!Number.isFinite(n) || n < 1000) return String(Math.max(0, Math.floor(n || 0)));
  return new Intl.NumberFormat(INTL_LOCALE[locale], { notation: 'compact', maximumFractionDigits: 1 }).format(n);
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

/** Thời lượng theo ISO 8601 (PT1M5S) cho dữ liệu có cấu trúc VideoObject. */
export function isoDuration(seconds: number | null): string | undefined {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return undefined;
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`;
}

/** Cắt mô tả cho thẻ meta: gọn một dòng, tối đa max ký tự, cắt ở ranh giới từ. */
export function metaDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** Độ dài tối đa của phần chữ trong đường dẫn video. */
const SLUG_MAX_LENGTH = 70;
const UUID_TAIL_RE = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * Phần chữ trong đường dẫn, lấy từ tiêu đề: bỏ dấu tiếng Việt, đ -> d, chữ thường, nối bằng "-".
 * "Mèo Con Phi Hành Gia!" -> "meo-con-phi-hanh-gia". Tiêu đề không có chữ cái Latin thì trả về "".
 */
export function videoSlug(title: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (base.length <= SLUG_MAX_LENGTH) return base;
  const cut = base.slice(0, SLUG_MAX_LENGTH);
  const dash = cut.lastIndexOf('-');
  return (dash > SLUG_MAX_LENGTH / 2 ? cut.slice(0, dash) : cut).replace(/-+$/, '');
}

/** Đoạn đường dẫn của một video: "<slug>-<uuid>", hoặc chỉ "<uuid>" khi tiêu đề không tạo được slug. */
export function videoSegment(video: { id: string; title: string }): string {
  const slug = videoSlug(video.title);
  return slug ? `${slug}-${video.id}` : video.id;
}

/** Đường dẫn chuẩn (canonical) của trang video, chưa có tiền tố ngôn ngữ. */
export function videoPath(video: { id: string; title: string }): string {
  return `/videos/${videoSegment(video)}`;
}

/** Đường dẫn trang nhúng (iframe) của video. */
export function videoEmbedPath(video: { id: string }): string {
  return `/embed/video/${video.id}`;
}

/**
 * Lấy mã video từ đoạn đường dẫn. Chấp nhận cả dạng cũ "<uuid>" lẫn dạng mới "<slug>-<uuid>".
 * Trả về null nếu không có UUID ở cuối.
 */
export function parseVideoSegment(segment: string): string | null {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return null;
  }
  const m = decoded.match(UUID_TAIL_RE);
  if (!m) return null;
  // Dạng có slug phải ngăn cách bằng "-" ngay trước UUID
  const before = decoded.slice(0, decoded.length - m[1].length);
  if (before.length > 0 && !before.endsWith('-')) return null;
  return m[1].toLowerCase();
}
