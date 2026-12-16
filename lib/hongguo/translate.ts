import type { HongguoItem } from './catalog';

/**
 * Dịch tự động tên, mô tả và thẻ phim từ tiếng Trung sang tiếng Việt.
 * Dùng MyMemory (miễn phí, không cần khóa). Đặt MYMEMORY_EMAIL trên server để tăng hạn mức.
 * Mọi lỗi đều rơi về chuỗi gốc, không làm hỏng trang.
 */

const HAN_RE = /[一-鿿]/;
const MAX_CHARS = 180;
const CONCURRENCY = 4;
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
  const out: string[] = new Array(texts.length);
  for (let i = 0; i < texts.length; i += CONCURRENCY) {
    const chunk = texts.slice(i, i + CONCURRENCY);
    const done = await Promise.all(chunk.map(translateOne));
    done.forEach((v, j) => {
      out[i + j] = v;
    });
  }
  return out;
}

/** Trả về bản sao của các phim với tên, mô tả và thẻ đã dịch sang tiếng Việt. */
export async function localizeItemsToVi(items: HongguoItem[]): Promise<HongguoItem[]> {
  if (items.length === 0) return items;
  const titles = await translateZhToVi(items.map((it) => it.title));
  const descs = await translateZhToVi(items.map((it) => it.desc));
  const tagLists = await Promise.all(items.map((it) => translateZhToVi(it.tags)));
  return items.map((it, i) => ({
    ...it,
    title: titles[i],
    desc: descs[i],
    tags: tagLists[i],
  }));
}
