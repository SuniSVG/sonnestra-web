'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { LogIn, UserPlus, ShieldCheck } from 'lucide-react';
import { useSession } from '@/hooks/use-session';
import { useT } from '@/components/i18n/LocaleProvider';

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
  const t = useT();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#94A3B8]">
        {t('auth.checking')}
      </div>
    );
  }

  if (user) return <>{children}</>;

  const encoded = encodeURIComponent(next);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-dots">
      <div className="glass animate-fade-up max-w-md w-full text-center rounded-3xl p-8 sm:p-10">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF9F1C] text-[#0B1220] flex items-center justify-center shadow-lg">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="mt-6 text-2xl font-bold">{title}</h1>
        <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed">{description}</p>

        <div className="mt-8 flex flex-col gap-3">
          <Link href={`/auth/login?next=${encoded}`} className="btn-primary">
            <LogIn className="w-4 h-4" />
            <span>{t('auth.login')}</span>
          </Link>
          <Link href={`/auth/login?mode=register&next=${encoded}`} className="btn-secondary">
            <UserPlus className="w-4 h-4" />
            <span>{t('auth.register')}</span>
          </Link>
        </div>

        <p className="mt-6 text-xs text-[#64748B]">{t('auth.noPassword')}</p>
      </div>
    </div>
  );
}
