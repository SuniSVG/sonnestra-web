import { HONGGUO_SITE } from '@/config/hongguo';

/**
 * Đọc danh sách phim từ các trang công khai của Hồng Quả (chỉ metadata, không có video).
 * Cùng cách đọc với VidHoa: dữ liệu nhúng sẵn trong HTML (series_id, series_name, episode_cnt...).
 */

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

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

function itemUrl(id: string): string {
  return `${HONGGUO_SITE}/player/${id}`;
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

function unesc(s: string): string {
  return s.replace(/\\u002F/g, '/').replace(/\\\//g, '/');
}

/** Lấy một mảng JSON theo khóa, cân bằng ngoặc và bỏ qua chuỗi. */
function extractJsonArray(html: string, key: string): unknown[] | null {
  const i = html.indexOf('"' + key + '"');
  if (i < 0) return null;
  const start = html.indexOf('[', i);
  if (start < 0) return null;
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
          return Array.isArray(parsed) ? parsed : null;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function str(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}

function normCatItem(raw: unknown): HongguoItem | null {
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
    tags: Array.isArray(it.tags) ? it.tags.map(str).filter(Boolean).slice(0, 4) : [],
    cover: str(it.series_cover),
    url: itemUrl(id),
  };
}

function normRankItem(raw: unknown): HongguoItem | null {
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
    tags: Array.isArray(it.tags) ? it.tags.map(str).filter(Boolean).slice(0, 4) : [],
    cover: str(it.cover),
    url: itemUrl(id),
  };
}

/** Phim đề xuất trên trang chủ (dữ liệu nhúng trong HTML). */
export async function listHome(limit: number): Promise<HongguoItem[]> {
  const html = await fetchText(`${HONGGUO_SITE}/`);
  const out: HongguoItem[] = [];
  const seen = new Set<string>();
  const re = /"series_id":"(\d{10,})"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < limit) {
    const id = m[1];
    if (seen.has(id)) continue;
    const win = html.slice(Math.max(0, m.index - 200), m.index + 1500);
    const name = /"series_name":"([^"]{1,80})"/.exec(win);
    if (!name) continue;
    const cnt = /"episode_cnt":(\d+)/.exec(win) || /"episode_count":(\d+)/.exec(win);
    const score = /"score":"?([\d.]+)"?/.exec(win);
    const cover = /"series_cover":"([^"]+)"/.exec(win);
    seen.add(id);
    out.push({
      id,
      title: unesc(name[1]),
      episodeCount: cnt ? parseInt(cnt[1], 10) : 0,
      score: score ? score[1] : '',
      desc: '',
      tags: [],
      cover: cover ? unesc(cover[1]) : '',
      url: itemUrl(id),
    });
  }
  return out;
}

/** Một thể loại (trang đầu). */
export async function listCategory(slug: string, limit: number): Promise<HongguoItem[]> {
  const html = await fetchText(`${HONGGUO_SITE}/category/${encodeURIComponent(slug)}`);
  const arr = extractJsonArray(html, 'recommendList') ?? [];
  return arr.map(normCatItem).filter((x): x is HongguoItem => x !== null).slice(0, limit);
}

/** Một bảng xếp hạng (trang đầu). */
export async function listRank(slug: string, limit: number): Promise<HongguoItem[]> {
  const html = await fetchText(`${HONGGUO_SITE}/rank/${encodeURIComponent(slug)}`);
  const arr = extractJsonArray(html, 'rankList') ?? [];
  return arr.map(normRankItem).filter((x): x is HongguoItem => x !== null).slice(0, limit);
}
