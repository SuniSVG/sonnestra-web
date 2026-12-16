import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import FlowTestPanel from '@/components/test/FlowTestPanel';
import { isFlowTestEnabled } from '@/lib/test-flow/bridge';
import { isPageAdmin } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Thử nghiệm Flow - SONNESTRA',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const dynamic = 'force-dynamic';

/**
 * Trang thử nghiệm tạo video/ảnh Google Flow qua cầu nối VPS.
 * Nằm trong khung ứng dụng (AppShell) như các trang làm việc khác.
 * Chỉ hiện khi SONNESTRA_FLOW_TEST_ENABLED=1 và người xem là admin. Còn lại trả 404.
 */
export default async function TestPage() {
  if (!isFlowTestEnabled() || !(await isPageAdmin())) notFound();
  return <FlowTestPanel />;
}
