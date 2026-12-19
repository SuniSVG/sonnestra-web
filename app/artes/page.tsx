import type { Metadata } from 'next';
import ArtesChatApp from '@/components/artes/chat/ArtesChatApp';
import '@/components/artes/chat/artes-chat.css';
// Cần: npm i katex (nếu chưa có) để KaTeX hiển thị công thức.
import 'katex/dist/katex.min.css';

export const metadata: Metadata = {
  title: 'Artes',
  robots: { index: false, follow: false },
};

/** Trang chat riêng, toàn màn hình. Bắt buộc đăng nhập (xem middleware trong README). */
export default function ArtesPage() {
  return <ArtesChatApp />;
}
