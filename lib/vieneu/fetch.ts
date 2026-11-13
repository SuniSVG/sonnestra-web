/**
 * Tải file nhị phân có báo tiến trình và lưu vào Cache API để lần sau khỏi tải lại.
 * Mọi thao tác cache đều là best-effort: lỗi cache không làm hỏng việc tải.
 */

const CACHE_NAME = 'vieneu-assets-v1';

export type ProgressFn = (loaded: number, total: number) => void;

async function openCache(): Promise<Cache | null> {
  try {
    if (typeof caches === 'undefined') return null;
    return await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

export async function fetchBytes(url: string, onProgress?: ProgressFn): Promise<ArrayBuffer> {
  const cache = await openCache();
  if (cache) {
    try {
      const hit = await cache.match(url);
      if (hit) {
        const buf = await hit.arrayBuffer();
        onProgress?.(buf.byteLength, buf.byteLength);
        return buf;
      }
    } catch {
      /* bỏ qua, tải lại từ mạng */
    }
  }

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Không tải được ${url.split('/').pop()} (HTTP ${res.status})`);

  const total = Number(res.headers.get('content-length')) || 0;
  let buf: ArrayBuffer;
  if (!res.body) {
    buf = await res.arrayBuffer();
    onProgress?.(buf.byteLength, total || buf.byteLength);
  } else {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      onProgress?.(loaded, total || loaded);
    }
    const merged = new Uint8Array(loaded);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    buf = merged.buffer;
  }

  if (cache) {
    try {
      await cache.put(url, new Response(buf.slice(0)));
    } catch {
      /* hết quota hoặc chế độ riêng tư: không cache */
    }
  }
  return buf;
}
