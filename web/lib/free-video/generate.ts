'use client';

import { FREE_VIDEO } from '@/config/free-video';
import { buildPayload, extractVideoUrl } from './payload';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

type StreamMessage = {
  type: string;
  stage?: string;
  message?: string;
  success?: boolean;
  data?: unknown[];
  output?: { data?: unknown[]; error?: string | null };
};

/** Gọi Space Gradio trực tiếp từ trình duyệt. Chỉ gọi sau khi máy chủ đã xác nhận còn lượt. */
export async function generateFreeVideo(
  prompt: string,
  image: File | null,
  onStatus: (message: string) => void,
  locale: Locale = 'vi'
): Promise<string> {
  const t = (vi: string, e: string) => pick(locale, { vi, en: e });
  if (FREE_VIDEO.apiName.startsWith('/REPLACE')) {
    throw new Error(t('Bản miễn phí chưa được cấu hình api_name. Vui lòng liên hệ quản trị viên.', 'The free plan is not configured yet. Please contact the administrator.'));
  }

  // Import động để gói @gradio/client chỉ tải khi người dùng thực sự tạo video
  const { Client, handle_file } = await import('@gradio/client');
  const app = await Client.connect(FREE_VIDEO.spaceUrl);
  const payload = buildPayload(prompt, image ? handle_file(image) : null);
  const job = app.submit(FREE_VIDEO.apiName, payload);

  for await (const raw of job) {
    const msg = raw as StreamMessage;
    console.info('[free-video] message:', msg);

    if (msg.type === 'status' && msg.stage === 'error') {
      throw new Error(msg.message ?? msg.output?.error ?? t('Máy chủ tạo video báo lỗi.', 'The video server reported an error.'));
    }
    if (msg.type === 'status' && msg.message) onStatus(msg.message);

    // Kết quả có thể nằm ở message "data" hoặc trong "output" của message trạng thái hoàn tất
    const outputs = msg.type === 'data' ? msg.data : msg.output?.data ?? msg.data;
    if (Array.isArray(outputs)) {
      const url = extractVideoUrl(outputs, FREE_VIDEO.spaceUrl);
      if (url) return url;
      throw new Error(t('Không đọc được đường dẫn video từ kết quả. Mở Console (F12) để xem chi tiết.', 'Could not read the video link from the result. Open the Console (F12) for details.'));
    }

    if (msg.type === 'status' && msg.stage === 'complete' && msg.success === false) {
      throw new Error(msg.message ?? msg.output?.error ?? t('Tác vụ thất bại trên máy chủ tạo video.', 'The job failed on the video server.'));
    }
  }

  throw new Error(t('Máy chủ kết thúc mà không trả video. Mở Console (F12) để xem chi tiết các thông điệp.', 'The server finished without returning a video. Open the Console (F12) for details.'));
}
