import React from 'react';
import AppShell from '@/components/shell/AppShell';

/** Các trang làm việc sau đăng nhập đều nằm trong khung ứng dụng (thanh bên + thanh trên). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
