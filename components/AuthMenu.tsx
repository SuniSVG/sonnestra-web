'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, LogOut } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

interface AuthMenuProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

/** Hiện "Đăng nhập / Đăng ký" khi chưa đăng nhập, email và "Đăng xuất" khi đã đăng nhập. */
export default function AuthMenu({ variant = 'desktop', onNavigate }: AuthMenuProps) {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Nếu thiếu cấu hình Supabase, chỉ ẩn phần đăng nhập, KHÔNG làm sập cả trang
    let unsubscribe: (() => void) | undefined;
    try {
      const supabase = createSupabaseBrowserClient();
      supabase.auth.getUser().then(({ data }) => {
        setEmail(data.user?.email ?? null);
        setReady(true);
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        setEmail(session?.user?.email ?? null);
      });
      unsubscribe = () => sub.subscription.unsubscribe();
    } catch (err) {
      console.error('[AuthMenu]', err);
      setReady(false);
    }
    return () => unsubscribe?.();
  }, []);

  const signOut = async () => {
    await createSupabaseBrowserClient().auth.signOut();
    setEmail(null);
    onNavigate?.();
    router.push('/');
    router.refresh();
  };

  if (!ready) return null;

  if (variant === 'mobile') {
    return email ? (
      <div className="px-3 py-2 space-y-2">
        <div className="text-xs text-[#94A3B8] truncate">{email}</div>
        <button
          onClick={signOut}
          className="w-full flex items-center justify-center gap-2 border border-[#26324D] text-[#F8FAFC] py-2 rounded-full text-sm"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    ) : (
      <Link
        href="/auth/login"
        onClick={onNavigate}
        className="flex items-center justify-center gap-2 border border-[#26324D] text-[#F8FAFC] py-2 rounded-full text-sm"
      >
        <LogIn className="w-4 h-4" />
        <span>Đăng nhập / Đăng ký</span>
      </Link>
    );
  }

  return email ? (
    <div className="flex items-center gap-2">
      <span className="hidden lg:inline max-w-[160px] truncate text-xs text-[#94A3B8]" title={email}>
        {email}
      </span>
      <button
        onClick={signOut}
        className="flex items-center gap-1.5 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] px-3 py-1.5 rounded-full text-xs text-[#F8FAFC] transition-colors"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Đăng xuất</span>
      </button>
    </div>
  ) : (
    <Link
      href="/auth/login"
      className="flex items-center gap-1.5 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] px-3 py-1.5 rounded-full text-xs text-[#F8FAFC] transition-colors"
    >
      <LogIn className="w-3.5 h-3.5" />
      <span>Đăng nhập / Đăng ký</span>
    </Link>
  );
}
