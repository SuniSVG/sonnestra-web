import { FREE_VIDEO } from '../../config/free-video';

/**
 * Thứ tự tham số khớp với /generate_video của Space (đã đối chiếu từ /gradio_api/info):
 *   0 prompt, 1 image_path, 2 height, 3 width, 4 duration_s, 5 seed,
 *   6 decoder (Radio), 7 auto_len, 8 randomize_seed, 9 do_enhance.
 */
export function buildPayload(prompt: string, image: unknown | null, seed: number = randomSeed()): unknown[] {
  return [
    prompt,
    image,
    832,
    1472,
    FREE_VIDEO.durationSeconds,
    seed,
    'conv',
    false,
    true,
    false,
  ];
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

/** Lấy URL video từ kết quả Gradio (chấp nhận URL, đường dẫn file, hoặc object {video: ...}). */
export function extractVideoUrl(output: unknown, spaceUrl: string): string | null {
  if (output == null) return null;

  if (typeof output === 'string') {
    if (/^https?:\/\//.test(output)) return output;
    if (/\.(mp4|webm|mov)$/i.test(output)) return `${spaceUrl}/gradio_api/file=${output}`;
    return null;
  }

  if (Array.isArray(output)) {
    for (const item of output) {
      const url = extractVideoUrl(item, spaceUrl);
      if (url) return url;
    }
    return null;
  }

  if (typeof output === 'object') {
    const o = output as Record<string, unknown>;
    if (typeof o.url === 'string') return o.url;
    if (typeof o.path === 'string') return `${spaceUrl}/gradio_api/file=${o.path}`;
    if ('video' in o) return extractVideoUrl(o.video, spaceUrl);
  }

  return null;
}
