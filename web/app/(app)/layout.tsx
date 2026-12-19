import React from 'react';
import type { Metadata } from 'next';
import AppShell from '@/components/shell/AppShell';
import { isProgenEnabled } from '@/lib/progen/bridge';
/** Khu vực sau đăng nhập: không lập chỉ mục để công cụ tìm kiếm không thu thập trang riêng tư. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Các trang làm việc sau đăng nhập đều nằm trong khung ứng dụng (thanh bên + thanh trên). */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Artes 1.0 hiện cho mọi người dùng đã đăng nhập khi tính năng đang bật.
  const showProgen = isProgenEnabled();
  return <AppShell showProgen={showProgen}>{children}</AppShell>;
}
