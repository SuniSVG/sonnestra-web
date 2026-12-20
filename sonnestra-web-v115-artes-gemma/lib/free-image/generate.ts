'use client';

import { FREE_IMAGE } from '@/config/free-image';
import { buildImagePayload, extractImageUrl, newSessionHash } from './payload';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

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
export async function generateFreeImage(
  prompt: string,
  onStatus: (message: string) => void,
  locale: Locale = 'vi'
): Promise<string> {
  const t = (vi: string, e: string) => pick(locale, { vi, en: e });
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
      throw new Error(locale !== 'vi' ? `The image server returned error ${join.status}. Please try again later.` : `Máy chủ tạo ảnh trả lỗi ${join.status}. Vui lòng thử lại sau.`);
    }

    const stream = await fetch(`${base}/gradio_api/queue/data?session_hash=${sessionHash}`, {
      headers: { Accept: 'text/event-stream' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!stream.ok || !stream.body) {
      throw new Error(t('Không đọc được kết quả từ máy chủ tạo ảnh.', 'Could not read the result from the image server.'));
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

        const url = handleMessage(msg, base, onStatus, locale);
        if (url) {
          await reader.cancel();
          return url;
        }
      }
    }

    throw new Error(t('Máy chủ kết thúc mà không trả ảnh. Mở Console (F12) để xem chi tiết.', 'The server finished without returning an image. Open the Console (F12) for details.'));
  } catch (err) {
    if (controller.signal.aborted) throw new Error(t('Tạo ảnh quá lâu. Vui lòng thử lại.', 'Image generation took too long. Please try again.'));
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Trả về URL ảnh khi đã hoàn tất, null nếu cần đợi thêm, hoặc ném lỗi. */
function handleMessage(msg: GradioMessage, spaceUrl: string, onStatus: (m: string) => void, locale: Locale = 'vi'): string | null {
  const t = (vi: string, e: string) => pick(locale, { vi, en: e });
  switch (msg.msg) {
    case 'estimation':
    case 'process_starts':
      if (typeof msg.rank === 'number' && msg.rank > 0) {
        onStatus(t(`Đang chờ trong hàng đợi (còn ${msg.rank} lượt trước)...`, `Waiting in the queue (${msg.rank} ahead)...`));
      } else {
        onStatus(t('Đang tạo ảnh...', 'Creating image...'));
      }
      return null;

    case 'process_completed': {
      if (msg.success === false) {
        throw new Error(msg.output?.error || t('Máy chủ tạo ảnh báo lỗi.', 'The image server reported an error.'));
      }
      const url = extractImageUrl(msg.output?.data ?? [], spaceUrl);
      if (!url) throw new Error(t('Không đọc được ảnh từ kết quả. Mở Console (F12) để xem chi tiết.', 'Could not read the image from the result. Open the Console (F12) for details.'));
      return url;
    }

    default:
      return null;
  }
}
