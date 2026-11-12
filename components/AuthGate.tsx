'use client';

import React from 'react';
import Link from 'next/link';
import { LogIn, UserPlus, ShieldCheck } from 'lucide-react';
import { useSession } from '@/hooks/use-session';

interface AuthGateProps {
  /** Đường dẫn quay lại sau khi đăng nhập */
  next: string;
  title: string;
  description: string;
  children: React.ReactNode;
}

/** Chỉ hiển thị nội dung khi đã đăng nhập. Chưa đăng nhập thì hiện thẻ hướng dẫn. */
export default function AuthGate({ next, title, description, children }: AuthGateProps) {
  const { user, loading } = useSession();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#94A3B8]">
        Đang kiểm tra đăng nhập...
      </div>
    );
  }

  if (user) return <>{children}</>;

  const encoded = encodeURIComponent(next);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-dots">
      <div className="glass animate-fade-up max-w-md w-full text-center rounded-3xl p-8 sm:p-10">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#FF9F1C] to-[#FFB347] text-[#0B1220] flex items-center justify-center shadow-lg shadow-[#FF9F1C]/25">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="mt-6 text-2xl font-bold">{title}</h1>
        <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed">{description}</p>

        <div className="mt-8 flex flex-col gap-3">
          <Link href={`/auth/login?next=${encoded}`} className="btn-primary">
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập</span>
          </Link>
          <Link href={`/auth/login?mode=register&next=${encoded}`} className="btn-secondary">
            <UserPlus className="w-4 h-4" />
            <span>Tạo tài khoản</span>
          </Link>
        </div>

        <p className="mt-6 text-xs text-[#64748B]">
          Đăng nhập bằng email hoặc Google. Không cần mật khẩu.
        </p>
      </div>
    </div>
  );
}
