import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isPageAdmin } from '@/lib/supabase/server';

/** Trang quản trị: luôn ở chế độ riêng tư. */
export const metadata: Metadata = {
  title: 'Quản trị - SONNESTRA',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

/**
 * Chặn ở máy chủ: không phải admin (kể cả chưa đăng nhập) thì trả 404, không lộ sự tồn tại của trang.
 * Các API admin vẫn kiểm tra quyền riêng bằng requireServerAdmin.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isPageAdmin())) notFound();
  return <>{children}</>;
}
