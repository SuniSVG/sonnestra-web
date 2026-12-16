import type { HongguoItem } from './catalog';

/**
 * Dịch tự động tên phim và thẻ từ tiếng Trung sang tiếng Việt.
 * Dùng MyMemory (miễn phí, không cần khóa). Đặt MYMEMORY_EMAIL trên server để tăng hạn mức.
 * Mô tả không được dịch vì trang không hiển thị và sẽ tốn hạn mức. Mọi lỗi rơi về chuỗi gốc.
 */

const HAN_RE = /[一-鿿]/;
const MAX_CHARS = 180;
const CONCURRENCY = 6;
const cache = new Map<string, string>();

async function translateOne(text: string): Promise<string> {
  const q = text.trim().slice(0, MAX_CHARS);
  if (!q || !HAN_RE.test(q)) return text;

  const hit = cache.get(q);
  if (hit !== undefined) return hit;

  const email = process.env.MYMEMORY_EMAIL;
  const url =
    'https://api.mymemory.translated.net/get?q=' +
    encodeURIComponent(q) +
    '&langpair=' +
    encodeURIComponent('zh-CN|vi') +
    (email ? '&de=' + encodeURIComponent(email) : '');

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return text;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    if (data.responseStatus && data.responseStatus !== 200) return text;
    const out = (data.responseData?.translatedText ?? '').trim();
    if (!out) return text;
    if (cache.size > 5000) cache.clear();
    cache.set(q, out);
    return out;
  } catch {
    return text;
  }
}

/** Dịch một danh sách chuỗi, giới hạn số yêu cầu chạy song song. */
export async function translateZhToVi(texts: string[]): Promise<string[]> {
  const unique = [...new Set(texts)];
  const map = new Map<string, string>();
  for (let i = 0; i < unique.length; i += CONCURRENCY) {
    const chunk = unique.slice(i, i + CONCURRENCY);
    const done = await Promise.all(chunk.map(translateOne));
    chunk.forEach((src, j) => map.set(src, done[j]));
  }
  return texts.map((t) => map.get(t) ?? t);
}

/** Bản sao của các phim với tên và thẻ đã dịch sang tiếng Việt. */
export async function localizeItemsToVi(items: HongguoItem[]): Promise<HongguoItem[]> {
  if (items.length === 0) return items;
  const titles = await translateZhToVi(items.map((it) => it.title));
  const tags = await translateZhToVi(items.flatMap((it) => it.tags));
  let k = 0;
  return items.map((it, i) => {
    const translatedTags = it.tags.map(() => tags[k++]);
    return { ...it, title: titles[i], tags: translatedTags };
  });
}
