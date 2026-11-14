import React from 'react';
import type { Metadata } from 'next';
import AppShell from '@/components/shell/AppShell';

/** Khu vực sau đăng nhập: không lập chỉ mục để công cụ tìm kiếm không thu thập trang riêng tư. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Các trang làm việc sau đăng nhập đều nằm trong khung ứng dụng (thanh bên + thanh trên). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
