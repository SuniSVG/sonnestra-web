import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProgenPanel from '@/components/progen/ProgenPanel';
import { isProgenEnabled } from '@/lib/progen/bridge';
import { isPageAdmin } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Artes 1.0 - SONNESTRA',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const dynamic = 'force-dynamic';

/**
 * Artes 1.0: tạo video bằng Google Flow qua cầu nối VPS.
 * Mọi người đã đăng nhập đều dùng được. Chỉ admin mới thấy ảnh, kiểm tra trước và trạng thái hệ thống.
 * Tắt tính năng (PROGEN_ENABLED khác 1) thì 404.
 */
export default async function ProgenPage() {
  if (!isProgenEnabled()) notFound();
  const isAdmin = await isPageAdmin();
  return <ProgenPanel isAdmin={isAdmin} />;
}
