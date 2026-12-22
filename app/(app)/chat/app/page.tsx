import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { isAdminEmail } from '@/lib/env';
import ArtesChatApp from '@/components/artes-chat/chat/ArtesChatApp';
import '@/components/artes-chat/chat/artes-chat.css';
// Cần gói katex (npm i katex) để KaTeX hiển thị công thức.
import 'katex/dist/katex.min.css';

export const metadata: Metadata = {
  title: 'Artes Chat',
  robots: { index: false, follow: false },
};

/** Trang chat riêng. Kiểm tra đăng nhập ngay trên server, không cần sửa middleware. */
export default async function ArtesChatPage() {
  const user = await getSessionUser();
  if (!user) redirect('/auth/login?next=/chat/app');
  // Chỉ admin mới thấy chỉ báo Gradio, nên chỉ admin mới gọi /api/chat/health.
  return <ArtesChatApp showStatus={isAdminEmail(user.email)} />;
}
