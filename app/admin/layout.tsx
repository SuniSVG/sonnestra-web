import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';

/** Trang quản trị: luôn ở chế độ riêng tư. */
export const metadata: Metadata = {
  title: 'Quản trị - SONNESTRA',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

/**
 * Cổng chặn phía server: chỉ quản trị viên đã xác thực mới nhận được giao diện /admin.
 * Người chưa đăng nhập và khách thường đều nhận 404, nên máy quét không phát hiện ra trang này.
 * Quyền thật vẫn do requireServerAdmin ở mọi /api/admin/* kiểm tra; đây là lớp thêm, không thay thế.
 * Quản trị viên cần đăng nhập trước (/auth/login) rồi mới vào /admin.
 */
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') notFound();
  return <>{children}</>;
}
