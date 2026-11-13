import { FREE_IMAGE } from '../../config/free-image';

/**
 * Thứ tự tham số khớp với data của request queue/join:
 *   0 prompt, 1 width, 2 height, 3 steps, 4 seed, 5 randomize_seed
 */
export function buildImagePayload(prompt: string, seed: number = randomSeed()): unknown[] {
  return [prompt, FREE_IMAGE.width, FREE_IMAGE.height, FREE_IMAGE.steps, seed, true];
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

/** Mã phiên ngẫu nhiên (khoảng 11 ký tự) cho Gradio queue */
export function newSessionHash(): string {
  return Math.random().toString(36).slice(2, 13).padEnd(11, '0');
}

const IMAGE_EXT = /\.(png|jpe?g|webp|gif)$/i;

/** Chuyển url hoặc đường dẫn file của Gradio thành URL tuyệt đối */
function resolveFile(p: string, spaceUrl: string): string {
  if (/^https?:\/\//.test(p)) return p;
  if (p.startsWith('/gradio_api/')) return `${spaceUrl}${p}`;
  return `${spaceUrl}/gradio_api/file=${p}`;
}

/** Lấy URL ảnh từ kết quả Gradio (chuỗi, mảng, hoặc object {url} / {path}). Trả null nếu không có ảnh. */
export function extractImageUrl(output: unknown, spaceUrl: string): string | null {
  if (output == null) return null;

  if (typeof output === 'string') {
    if (/^https?:\/\//.test(output) || output.startsWith('/gradio_api/') || IMAGE_EXT.test(output)) {
      return resolveFile(output, spaceUrl);
    }
    return null;
  }

  if (Array.isArray(output)) {
    for (const item of output) {
      const url = extractImageUrl(item, spaceUrl);
      if (url) return url;
    }
    return null;
  }

  if (typeof output === 'object') {
    const o = output as Record<string, unknown>;
    if (typeof o.url === 'string') return resolveFile(o.url, spaceUrl);
    if (typeof o.path === 'string') return resolveFile(o.path, spaceUrl);
    if ('image' in o) return extractImageUrl(o.image, spaceUrl);
  }

  return null;
}
