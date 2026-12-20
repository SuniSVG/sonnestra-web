'use client';

import React from 'react';
import { useSession } from '@/hooks/use-session';
import LandingPage from '@/components/landing/LandingPage';
import AppShell from '@/components/shell/AppShell';
import StudioHome from '@/components/studio/StudioHome';

/** Khách: trang giới thiệu. Đã đăng nhập: studio trong khung ứng dụng. */
export default function HomeView() {
  const { user, loading } = useSession();

  if (loading) return <div className="min-h-screen bg-[#0A0F1A]" />;
  if (!user) return <LandingPage />;

  return (
    <AppShell>
      <StudioHome />
    </AppShell>
  );
}
