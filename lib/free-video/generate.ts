'use client';

import { FREE_VIDEO } from '@/config/free-video';
import { buildPayload, extractVideoUrl } from './payload';

type StreamMessage = {
  type: string;
  stage?: string;
  message?: string;
  data?: unknown[];
};

/** Gọi Space Gradio trực tiếp từ trình duyệt. Chỉ gọi sau khi máy chủ đã xác nhận còn lượt. */
export async function generateFreeVideo(
  prompt: string,
  image: File | null,
  onStatus: (message: string) => void
): Promise<string> {
  if (FREE_VIDEO.apiName.startsWith('/REPLACE')) {
    throw new Error('Bản miễn phí chưa được cấu hình api_name. Vui lòng liên hệ quản trị viên.');
  }

  // Import động để gói @gradio/client chỉ tải khi người dùng thực sự tạo video
  const { Client, handle_file } = await import('@gradio/client');
  const app = await Client.connect(FREE_VIDEO.spaceUrl);
  const payload = buildPayload(prompt, image ? handle_file(image) : null);
  const job = app.submit(FREE_VIDEO.apiName, payload);

  for await (const raw of job) {
    const msg = raw as StreamMessage;
    if (msg.type === 'status' && msg.stage === 'error') {
      throw new Error(msg.message ?? 'Máy chủ tạo video báo lỗi.');
    }
    if (msg.type === 'status' && msg.message) onStatus(msg.message);
    if (msg.type === 'data') {
      const url = extractVideoUrl(msg.data, FREE_VIDEO.spaceUrl);
      if (!url) throw new Error('Không đọc được đường dẫn video từ kết quả.');
      return url;
    }
  }

  throw new Error('Tác vụ kết thúc mà không có video.');
}
