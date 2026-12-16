import { createClient } from '@supabase/supabase-js';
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
  episodeCount: number;
  epDurationSec: number;
  score: string;
  desc: string;
  tags: string[];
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
    episodeCount: r.episode_count,
    epDurationSec: r.ep_duration_sec,
    score: r.score,
    desc: vi && r.description_vi ? r.description_vi : r.description,
    tags: vi && r.tags_vi ? r.tags.map((t, i) => r.tags_vi?.[i] || t) : r.tags,
    cover: r.cover,
    url: r.official_url,
    sections: r.sections ?? [],
  };
}

/** Tất cả phim, nhóm theo slug mục. Một phim có thể nằm trong nhiều mục. */
/** Supabase trả tối đa 1000 dòng mỗi lần, nên đọc theo từng trang cho đến hết. */
async function loadAllRows(): Promise<Row[]> {
  const PAGE = 1000;
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db()
      .from('hongguo_series')
      .select('id,title,title_vi,episode_count,ep_duration_sec,score,description,description_vi,tags,tags_vi,cover,official_url,sections')
      .order('episode_count', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as Row[];
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }
  return rows;
}

export async function loadSeriesBySection(locale: Locale): Promise<Map<string, HongguoItem[]>> {
  const out = new Map<string, HongguoItem[]>();
  for (const r of await loadAllRows()) {
    const item = toItem(r, locale);
    for (const slug of item.sections) {
      const list = out.get(slug) ?? [];
      list.push(item);
      out.set(slug, list);
    }
  }
  return out;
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
