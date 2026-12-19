import { createWatermarkEngine, type WatermarkCanvas, type WatermarkEngine } from './browser.js';

export type RemoveStatus = 'removed' | 'not-detected';

export interface RemoveImageResult {
  blob: Blob;
  status: RemoveStatus;
  width: number;
  height: number;
}

export interface VideoProgress {
  phase: 'detect' | 'export';
  /** Tiến độ của pha hiện tại, từ 0 đến 1. */
  progress: number;
}

export type RemoveVideoResult =
  | { status: 'removed'; blob: Blob; width: number; height: number; durationSec: number }
  | { status: 'not-detected' };

let enginePromise: Promise<WatermarkEngine> | null = null;

/** Engine nạp lười và dùng lại cho mọi ảnh, vì bảng alpha khá nặng. */
function getEngine(): Promise<WatermarkEngine> {
  if (!enginePromise) {
    enginePromise = createWatermarkEngine().catch((err) => {
      enginePromise = null;
      throw err;
    });
  }
  return enginePromise;
}

async function canvasToPngBlob(canvas: WatermarkCanvas): Promise<Blob> {
  if ('convertToBlob' in canvas && typeof canvas.convertToBlob === 'function') {
    return canvas.convertToBlob({ type: 'image/png' });
  }
  const html = canvas as HTMLCanvasElement;
  const blob = await new Promise<Blob | null>((resolve) => html.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('encode');
  return blob;
}

/**
 * Xóa watermark Gemini khỏi một file ảnh, hoàn toàn trên trình duyệt.
 * Trả về PNG (không mất chất lượng) và trạng thái để UI báo nếu không có watermark.
 */
export async function removeGeminiWatermarkFromFile(file: File): Promise<RemoveImageResult> {
  const engine = await getEngine();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = await engine.removeWatermarkFromImage(bitmap);
    const meta = canvas.__watermarkMeta;
    const blob = await canvasToPngBlob(canvas);
    return {
      blob,
      status: meta?.applied === false ? 'not-detected' : 'removed',
      width: bitmap.width,
      height: bitmap.height,
    };
  } finally {
    bitmap.close();
  }
}

/** Trình duyệt có WebCodecs (Chrome, Edge mới) mới đọc và xuất được video H.264. */
export function supportsVideoRemoval(): boolean {
  return typeof VideoDecoder !== 'undefined' && typeof VideoEncoder !== 'undefined';
}

/**
 * Xóa watermark Gemini khỏi video MP4/WebM/MOV, hoàn toàn trên trình duyệt.
 * Bước detect chạy trước: video không có logo Gemini sẽ dừng ngay, không tốn thời gian xuất.
 * Kết quả là MP4 H.264, giữ nguyên âm thanh khi có thể.
 */
export async function removeGeminiWatermarkFromVideo(
  file: File,
  options: { signal?: AbortSignal; onProgress?: (p: VideoProgress) => void } = {}
): Promise<RemoveVideoResult> {
  // Nạp lười: mediabunny và pipeline video chỉ tải khi người dùng thật sự chọn video
  const { detectGeminiVideoWatermark, removeGeminiVideoWatermark } = await import('./video/videoExport.js');
  const onProgress = (p: { phase?: string; progress?: number }) => {
    options.onProgress?.({
      phase: p.phase === 'export' ? 'export' : 'detect',
      progress: typeof p.progress === 'number' ? p.progress : 0,
    });
  };

  const detected = await detectGeminiVideoWatermark(file, { signal: options.signal, onProgress });
  if (!detected.detection?.isConfident) {
    return { status: 'not-detected' };
  }

  const result = await removeGeminiVideoWatermark(file, {
    signal: options.signal,
    onProgress,
    detection: detected,
    preserveAudio: true,
  });

  return {
    status: 'removed',
    blob: result.blob,
    width: result.metadata?.width ?? 0,
    height: result.metadata?.height ?? 0,
    durationSec: result.metadata?.duration ?? 0,
  };
}
