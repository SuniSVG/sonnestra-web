import React from 'react';
import type { Metadata } from 'next';

/** Trang đăng nhập/đăng ký: không lập chỉ mục, không để công cụ tìm kiếm thu thập. */
export const metadata: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
