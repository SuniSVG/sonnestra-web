/**
 * Đọc danh sách phim từ các trang công khai của Hồng Quả (chỉ metadata, không có video).
 * Dữ liệu nằm sẵn trong HTML của trang thể loại (/category/<slug>) và bảng xếp hạng (/rank/<slug>),
 * có phân trang bằng ?page=N và tổng số trang (totalPages).
 */

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const BASE = 'https://hongguoduanju.com';

export type HongguoListKind = 'category' | 'rank';

export interface HongguoItem {
  id: string;
  title: string;
  episodeCount: number;
  score: string;
  desc: string;
  tags: string[];
  /** Ảnh bìa (URL CDN của Hồng Quả). Có thể rỗng. */
  cover: string;
  /** Trang chính thức của phim trên Hồng Quả, nơi người xem thực sự xem phim. */
  url: string;
}

interface PageResult {
  items: HongguoItem[];
  totalPages: number;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9' },
    signal: AbortSignal.timeout(15000),
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Hồng Quả trả HTTP ${res.status} cho ${url}`);
  return res.text();
}

/** Lấy một mảng JSON theo khóa, cân bằng ngoặc và bỏ qua chuỗi. */
function extractJsonArray(html: string, key: string): unknown[] {
  const i = html.indexOf('"' + key + '"');
  if (i < 0) return [];
  const start = html.indexOf('[', i);
  if (start < 0) return [];
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let k = start; k < html.length; k++) {
    const c = html[k];
    if (esc) { esc = false; continue; }
    if (c === '\\') { esc = true; continue; }
    if (c === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (c === '[') depth++;
    else if (c === ']') {
      depth--;
      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(html.slice(start, k + 1));
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}

function str(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}

function tagsOf(v: unknown): string[] {
  return Array.isArray(v) ? v.map(str).filter(Boolean).slice(0, 4) : [];
}

function totalPagesOf(html: string): number {
  const m = /"totalPages":(\d+)/.exec(html);
  return m ? Math.max(1, parseInt(m[1], 10)) : 1;
}

function normCategory(raw: unknown): HongguoItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const it = raw as Record<string, unknown>;
  const id = str(it.series_id);
  if (!id) return null;
  return {
    id,
    title: str(it.series_name),
    episodeCount: parseInt(str(it.episode_cnt) || '0', 10) || 0,
    score: str(it.rating),
    desc: str(it.series_intro),
    tags: tagsOf(it.tags),
    cover: str(it.series_cover),
    url: `${BASE}/player/${id}`,
  };
}

function normRank(raw: unknown): HongguoItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const it = raw as Record<string, unknown>;
  const id = str(it.seriesId ?? it.id);
  if (!id) return null;
  return {
    id,
    title: str(it.title),
    episodeCount: Array.isArray(it.episodeVids) ? it.episodeVids.length : 0,
    score: '',
    desc: str(it.description),
    tags: tagsOf(it.tags),
    cover: str(it.cover),
    url: `${BASE}/player/${id}`,
  };
}

/** Một trang của thể loại hoặc bảng xếp hạng. page bắt đầu từ 1. */
export async function fetchListPage(kind: HongguoListKind, slug: string, page: number): Promise<PageResult> {
  const path = kind === 'category' ? 'category' : 'rank';
  const qs = page > 1 ? `?page=${page}` : '';
  const html = await fetchText(`${BASE}/${path}/${encodeURIComponent(slug)}${qs}`);
  const raw = kind === 'category' ? extractJsonArray(html, 'recommendList') : extractJsonArray(html, 'rankList');
  const normalize = kind === 'category' ? normCategory : normRank;
  const items = raw.map(normalize).filter((x): x is HongguoItem => x !== null);
  return { items, totalPages: totalPagesOf(html) };
}

/**
 * Gom tất cả phim của một mục qua nhiều trang (tối đa maxPages trang), bỏ trùng theo id.
 * Trang đầu lấy trước để biết tổng số trang, các trang sau tải song song.
 */
export async function listAll(kind: HongguoListKind, slug: string, maxPages: number): Promise<HongguoItem[]> {
  const first = await fetchListPage(kind, slug, 1);
  const last = Math.min(first.totalPages, maxPages);
  const rest = last > 1
    ? await Promise.all(Array.from({ length: last - 1 }, (_, i) => fetchListPage(kind, slug, i + 2).then((p) => p.items)))
    : [];
  const seen = new Set<string>();
  const out: HongguoItem[] = [];
  for (const item of [first.items, ...rest].flat()) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}
