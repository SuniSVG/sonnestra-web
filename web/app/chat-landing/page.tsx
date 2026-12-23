import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import ChatLanding from '@/components/chat-landing/ChatLanding';
import { isChatHost } from '@/lib/chat/host';

/**
 * Trang giới thiệu của tên miền chat.sonnestra.io.vn.
 * Middleware chuyển đường dẫn gốc của tên miền chat về đây. Trang này không mở trên tên miền chính,
 * để không tạo hai địa chỉ trùng nội dung. Môi trường phát triển (localhost) vẫn xem được.
 */
export const metadata: Metadata = {
  title: 'Artes Chat · Trợ lý AI của SONNESTRA',
  description:
    'Artes Chat là trợ lý AI của SONNESTRA để trò chuyện, viết văn bản, sửa mã nguồn và nhập bằng giọng nói. Đăng nhập để bắt đầu.',
};

export default async function ChatLandingRoute() {
  if (process.env.NODE_ENV === 'production') {
    const h = await headers();
    if (!isChatHost(new Headers(h))) notFound();
  }
  return <ChatLanding />;
}
