'use client';

import { FREE_IMAGE } from '@/config/free-image';
import { buildImagePayload, extractImageUrl, newSessionHash } from './payload';

interface GradioMessage {
  msg?: string;
  success?: boolean;
  rank?: number | null;
  output?: { data?: unknown[]; error?: string | null };
}

const TIMEOUT_MS = 180_000;

/**
 * Gọi Space Z-Image Turbo trực tiếp từ trình duyệt theo đúng luồng:
 *   1. POST /gradio_api/queue/join  (gửi yêu cầu)
 *   2. GET  /gradio_api/queue/data  (đọc luồng sự kiện SSE cho đến khi có kết quả)
 * Chỉ gọi sau khi máy chủ đã xác nhận còn lượt.
 */
export async function generateFreeImage(prompt: string, onStatus: (message: string) => void): Promise<string> {
  const base = FREE_IMAGE.spaceUrl;
  const sessionHash = newSessionHash();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const join = await fetch(`${base}/gradio_api/queue/join?__theme=system`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: buildImagePayload(prompt),
        event_data: null,
        fn_index: FREE_IMAGE.fnIndex,
        trigger_id: FREE_IMAGE.triggerId,
        session_hash: sessionHash,
      }),
      signal: controller.signal,
    });
    if (!join.ok) {
      throw new Error(`Máy chủ tạo ảnh trả lỗi ${join.status}. Vui lòng thử lại sau.`);
    }

    const stream = await fetch(`${base}/gradio_api/queue/data?session_hash=${sessionHash}`, {
      headers: { Accept: 'text/event-stream' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!stream.ok || !stream.body) {
      throw new Error('Không đọc được kết quả từ máy chủ tạo ảnh.');
    }

    const reader = stream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw) continue;

        let msg: GradioMessage;
        try {
          msg = JSON.parse(raw) as GradioMessage;
        } catch {
          continue;
        }
        console.info('[free-image] message:', msg);

        const url = handleMessage(msg, base, onStatus);
        if (url) {
          await reader.cancel();
          return url;
        }
      }
    }

    throw new Error('Máy chủ kết thúc mà không trả ảnh. Mở Console (F12) để xem chi tiết.');
  } catch (err) {
    if (controller.signal.aborted) throw new Error('Tạo ảnh quá lâu. Vui lòng thử lại.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Trả về URL ảnh khi đã hoàn tất, null nếu cần đợi thêm, hoặc ném lỗi. */
function handleMessage(msg: GradioMessage, spaceUrl: string, onStatus: (m: string) => void): string | null {
  switch (msg.msg) {
    case 'estimation':
    case 'process_starts':
      if (typeof msg.rank === 'number' && msg.rank > 0) {
        onStatus(`Đang chờ trong hàng đợi (còn ${msg.rank} lượt trước)...`);
      } else {
        onStatus('Đang tạo ảnh...');
      }
      return null;

    case 'process_completed': {
      if (msg.success === false) {
        throw new Error(msg.output?.error || 'Máy chủ tạo ảnh báo lỗi.');
      }
      const url = extractImageUrl(msg.output?.data ?? [], spaceUrl);
      if (!url) throw new Error('Không đọc được ảnh từ kết quả. Mở Console (F12) để xem chi tiết.');
      return url;
    }

    default:
      return null;
  }
}
