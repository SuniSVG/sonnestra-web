import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProgenPanel from '@/components/progen/ProgenPanel';
import { isProgenEnabled } from '@/lib/progen/bridge';
import { isPageAdmin } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Thử nghiệm Flow - SONNESTRA',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const dynamic = 'force-dynamic';

/**
 * Trang thử nghiệm tạo video/ảnh Google Flow qua cầu nối VPS.
 * Nằm trong khung ứng dụng (AppShell) như các trang làm việc khác.
 * Chỉ hiện khi PROGEN_ENABLED=1 và người xem là admin. Còn lại trả 404.
 */
export default async function TestPage() {
  if (!isProgenEnabled() || !(await isPageAdmin())) notFound();
  return <ProgenPanel />;
}
