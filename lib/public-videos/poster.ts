/**
 * Chỉ chạy trong trình duyệt. Lấy một khung hình làm ảnh bìa (JPEG) và đọc thời lượng của video.
 * Nguồn có thể là File (khi admin vừa chọn file) hoặc URL (video cũ đã nằm trên VPS).
 * Với URL, VPS phải trả header Access-Control-Allow-Origin cho /public/, nếu không trình duyệt
 * không cho đọc điểm ảnh (canvas bị "tainted") và hàm ném lỗi CORS.
 */

const MAX_WIDTH = 1280;
const JPEG_QUALITY = 0.85;
const TIMEOUT_MS = 30_000;

export interface PosterResult {
  blob: Blob;
  durationSeconds: number | null;
}

export class PosterCorsError extends Error {}

export function capturePoster(source: File | string): Promise<PosterResult> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const objectUrl = typeof source === 'string' ? null : URL.createObjectURL(source);
    let done = false;

    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      cleanup();
      fn();
    };
    const timer = window.setTimeout(() => finish(() => reject(new Error('Hết thời gian đọc video.'))), TIMEOUT_MS);

    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    if (typeof source === 'string') video.crossOrigin = 'anonymous';

    video.onerror = () => finish(() => reject(new Error('Trình duyệt không đọc được video này.')));

    video.onloadedmetadata = () => {
      const d = video.duration;
      // Lấy khung ở 1 giây (hoặc 25% với video ngắn) để tránh khung đen đầu video
      const at = Number.isFinite(d) && d > 0 ? Math.min(d, Math.max(0.1, Math.min(1, d * 0.25))) : 0.1;
      video.currentTime = at;
    };

    video.onseeked = () => {
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) throw new Error('Video không có hình.');
        const scale = Math.min(1, MAX_WIDTH / w);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Trình duyệt không hỗ trợ canvas.');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : null;
        canvas.toBlob(
          (blob) => {
            if (!blob) finish(() => reject(new Error('Không tạo được ảnh JPEG.')));
            else finish(() => resolve({ blob, durationSeconds: duration }));
          },
          'image/jpeg',
          JPEG_QUALITY
        );
      } catch (err: unknown) {
        // SecurityError: canvas bị chặn đọc vì thiếu CORS
        if (err instanceof DOMException && err.name === 'SecurityError') {
          finish(() => reject(new PosterCorsError('VPS chưa bật CORS cho /public/, không đọc được khung hình.')));
        } else {
          finish(() => reject(err instanceof Error ? err : new Error('Không tạo được ảnh bìa.')));
        }
      }
    };

    video.src = objectUrl ?? (source as string);
  });
}

/** Gửi ảnh bìa (và thời lượng) lên server cho video đã đăng. Trả về thông điệp lỗi, hoặc null nếu thành công. */
export async function uploadPoster(videoId: string, poster: PosterResult): Promise<string | null> {
  const qs = poster.durationSeconds !== null ? `?duration=${poster.durationSeconds}` : '';
  const res = await fetch(`/api/admin/public-videos/${videoId}/thumbnail${qs}`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg' },
    body: poster.blob,
  });
  if (res.ok) return null;
  const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
  return body?.error?.message ?? `Lỗi ${res.status}`;
}
