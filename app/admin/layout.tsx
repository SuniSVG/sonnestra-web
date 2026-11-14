import React from 'react';
import type { Metadata } from 'next';

/** Trang quản trị: luôn ở chế độ riêng tư. */
export const metadata: Metadata = {
  title: 'Quản trị - SONNESTRA',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
