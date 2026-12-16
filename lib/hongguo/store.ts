import { createClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import { env } from '@/lib/env';
import type { Locale } from '@/lib/i18n/config';

/**
 * Đọc danh sách phim Hồng Quả từ Supabase. Dữ liệu do VPS đồng bộ mỗi 6 giờ (hongguo/sync.ts).
 * Trang không gọi hongguoduanju.com nữa, nên không còn timeout khi mở trang.
 * Chỉ có metadata và đường dẫn trang chính thức. Không có video.
 */

export interface HongguoItem {
  id: string;
  title: string;
  /** Tên gốc tiếng Trung, luôn có. Hiển thị kèm tên đã dịch trên thẻ phim. */
  titleOriginal: string;
  episodeCount: number;
  epDurationSec: number;
  score: string;
  desc: string;
  tags: string[];
  /** Thẻ gốc tiếng Trung, cùng thứ tự với `tags`. */
  tagsOriginal: string[];
  cover: string;
  url: string;
  sections: string[];
}

interface Row {
  id: string;
  title: string;
  title_vi: string | null;
  episode_count: number;
  ep_duration_sec: number;
  score: string;
  description: string;
  description_vi: string | null;
  tags: string[];
  tags_vi: (string | null)[] | null;
  cover: string;
  official_url: string;
  sections: string[];
}

export interface SyncStatus {
  lastSuccessAt: string | null;
  ok: boolean;
}

const SERIES_COLUMNS =
  'id,title,title_vi,episode_count,ep_duration_sec,score,description,description_vi,tags,tags_vi,cover,official_url,sections';

function db() {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Ở tiếng Việt dùng bản dịch đã lưu. Mục nào chưa dịch (null hoặc rỗng) thì hiện chữ gốc tiếng Trung,
 * kể cả từng thẻ riêng lẻ. Ở các ngôn ngữ khác giữ chữ gốc.
 */
function toItem(r: Row, locale: Locale): HongguoItem {
  const vi = locale === 'vi';
  return {
    id: r.id,
    title: vi && r.title_vi ? r.title_vi : r.title,
    titleOriginal: r.title,
    episodeCount: r.episode_count,
    epDurationSec: r.ep_duration_sec,
    score: r.score,
    desc: vi && r.description_vi ? r.description_vi : r.description,
    tags: vi && r.tags_vi ? r.tags.map((t, i) => r.tags_vi?.[i] || t) : r.tags,
    tagsOriginal: r.tags,
    cover: r.cover,
    url: r.official_url,
    sections: r.sections ?? [],
  };
}

export interface SectionPage {
  items: HongguoItem[];
  /** Tổng số phim trong mục, không phụ thuộc giới hạn đang tải. */
  total: number;
}

/** Lấy `limit` phim của một mục, bắt đầu từ `offset`, đã sắp theo số tập giảm dần. */
export async function loadSectionItems(
  slug: string,
  offset: number,
  limit: number,
  locale: Locale,
): Promise<SectionPage> {
  const { data, error, count } = await db()
    .from('hongguo_series')
    .select(SERIES_COLUMNS, { count: 'exact' })
    .contains('sections', [slug])
    .order('episode_count', { ascending: false })
    .order('id', { ascending: true })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);
  return {
    items: ((data ?? []) as unknown as Row[]).map((r) => toItem(r, locale)),
    total: count ?? 0,
  };
}

/**
 * Tìm phim theo tên (tiếng Việt và tiếng Trung gốc) trên toàn bộ bảng, không giới hạn theo mục.
 * `query` phải đã qua normalizeSearchQuery. Kết quả sắp theo số tập giảm dần, giống các mục.
 */
export async function searchSeries(query: string, offset: number, limit: number, locale: Locale): Promise<SectionPage> {
  if (!query) return { items: [], total: 0 };
  const pattern = `*${query}*`;
  const { data, error, count } = await db()
    .from('hongguo_series')
    .select(SERIES_COLUMNS, { count: 'exact' })
    .or(`title.ilike.${pattern},title_vi.ilike.${pattern}`)
    .order('episode_count', { ascending: false })
    .order('id', { ascending: true })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);
  return {
    items: ((data ?? []) as unknown as Row[]).map((r) => toItem(r, locale)),
    total: count ?? 0,
  };
}

/** Trang đầu của từng mục (dùng khi render HTML). */
export async function loadSectionPages(slugs: string[], limit: number, locale: Locale): Promise<Map<string, SectionPage>> {
  const entries = await Promise.all(
    slugs.map(async (slug) => [slug, await loadSectionItems(slug, 0, limit, locale)] as const),
  );
  return new Map(entries);
}

export async function findSeries(id: string, locale: Locale): Promise<HongguoItem | null> {
  const { data, error } = await db()
    .from('hongguo_series')
    .select('id,title,title_vi,episode_count,ep_duration_sec,score,description,description_vi,tags,tags_vi,cover,official_url,sections')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toItem(data as Row, locale) : null;
}

export async function getSyncStatus(): Promise<SyncStatus> {
  const { data } = await db()
    .from('hongguo_sync_status')
    .select('last_success_at,ok')
    .eq('id', 1)
    .maybeSingle();
  return { lastSuccessAt: data?.last_success_at ?? null, ok: Boolean(data?.ok) };
}

/** Số giây giữ kết quả trong data cache của Next. Dữ liệu được đồng bộ mỗi 6 giờ nên 15 phút là an toàn. */
const DATA_CACHE_SECONDS = 900;

/**
 * Bản có cache của loadSectionPages và getSyncStatus. Trang /hongguo gọi headers() nên không cache
 * được HTML, nếu không mỗi lần mở trang đều phải chờ 8 truy vấn Supabase (có count exact) xong mới
 * trả HTML. Cache ở tầng dữ liệu giúp phần lớn lượt truy cập chỉ đọc bộ nhớ đệm.
 * Lỗi không được cache: hàm ném lỗi thì lượt sau gọi lại ngay.
 */
export async function loadSectionPagesCached(slugs: string[], limit: number, locale: Locale): Promise<Map<string, SectionPage>> {
  // unstable_cache lưu kết quả bằng JSON, mà JSON không giữ được Map (Map thành {} khi đọc lại).
  // Nên cache mảng cặp [key, value] rồi mới dựng lại Map bên ngoài.
  const entries = await unstable_cache(
    async () => [...(await loadSectionPages(slugs, limit, locale))],
    ['hongguo-section-pages', locale, slugs.join(','), String(limit)],
    { revalidate: DATA_CACHE_SECONDS },
  )();
  return new Map(entries);
}

export function getSyncStatusCached(): Promise<SyncStatus> {
  return unstable_cache(() => getSyncStatus(), ['hongguo-sync-status'], { revalidate: DATA_CACHE_SECONDS })();
}
