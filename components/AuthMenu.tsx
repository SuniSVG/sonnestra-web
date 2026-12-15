'use client';
import { useLocalizePath } from '@/components/i18n/LocalizedLink';

import React, { useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useRouter } from 'next/navigation';
import { LogIn, LogOut, User, Settings, LayoutDashboard, ChevronDown, Shield } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useSession, displayNameOf, initialsOf } from '@/hooks/use-session';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

interface AuthMenuProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

/** Desktop: nút đăng nhập, hoặc avatar mở menu tài khoản. Mobile: danh sách trong ngăn menu. */
export default function AuthMenu({ variant = 'desktop', onNavigate }: AuthMenuProps) {
  const router = useRouter();
  const lp = useLocalizePath();
  const locale = useLocale();
  const { user, loading } = useSession();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const signOut = async () => {
    try {
      await createSupabaseBrowserClient().auth.signOut();
    } finally {
      setOpen(false);
      onNavigate?.();
      router.push(lp('/'));
      router.refresh();
    }
  };

  if (loading) return null;

  const name = displayNameOf(user);

  if (variant === 'mobile') {
    return user ? (
      <div className="px-3 py-2 space-y-2">
        <div className="flex items-center gap-3">
          <Avatar name={name} size="md" />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{name}</div>
            <div className="text-xs text-[#94A3B8] truncate">{user.email}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link href="/profile" onClick={onNavigate} className="btn-secondary btn-sm">
            <User className="w-4 h-4" /> {pick(locale, { en: 'Profile', vi: 'Hồ sơ', zh: '个人资料' })}
          </Link>
          <Link href="/settings" onClick={onNavigate} className="btn-secondary btn-sm">
            <Settings className="w-4 h-4" /> {pick(locale, { en: 'Settings', vi: 'Cài đặt', zh: '设置' })}
          </Link>
        </div>
        <button onClick={signOut} className="w-full btn-secondary btn-sm">
          <LogOut className="w-4 h-4" /> {pick(locale, { en: 'Sign out', vi: 'Đăng xuất', zh: '退出登录' })}
        </button>
      </div>
    ) : (
      <Link href="/auth/login" onClick={onNavigate} className="btn-primary w-full">
        <LogIn className="w-4 h-4" />
        <span>{pick(locale, { en: 'Log in / Sign up', vi: 'Đăng nhập / Đăng ký', zh: '登录 / 注册' })}</span>
      </Link>
    );
  }

  if (!user) {
    return (
      <Link href="/auth/login" className="btn-secondary btn-sm">
        <LogIn className="w-3.5 h-3.5" />
        <span>{pick(locale, { en: 'Log in', vi: 'Đăng nhập', zh: '登录' })}</span>
      </Link>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-[#26324D] bg-[#121B2E] hover:bg-[#1A2540] pl-1 pr-2.5 py-1 transition-colors"
      >
        <Avatar name={name} size="sm" />
        <span className="hidden lg:block max-w-[120px] truncate text-xs text-[#F8FAFC]">{name}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#94A3B8] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="glass animate-fade-up absolute right-0 mt-2 w-64 rounded-2xl p-2 z-50"
        >
          <div className="px-3 py-2.5 border-b border-[#26324D] mb-1">
            <div className="text-sm font-semibold truncate">{name}</div>
            <div className="text-xs text-[#94A3B8] truncate">{user.email}</div>
          </div>
          <MenuItem href="/profile" icon={User} label={pick(locale, { en: 'Profile', vi: 'Hồ sơ', zh: '个人资料' })} onClick={() => setOpen(false)} />
          <MenuItem href="/settings" icon={Settings} label={pick(locale, { en: 'Settings', vi: 'Cài đặt', zh: '设置' })} onClick={() => setOpen(false)} />
          <MenuItem href="/dashboard" icon={LayoutDashboard} label={pick(locale, { en: 'Dashboard', vi: 'Bảng điều khiển', zh: '控制面板' })} onClick={() => setOpen(false)} />
          <MenuItem href="/admin" icon={Shield} label={pick(locale, { en: 'Admin', vi: 'Quản trị', zh: '管理员' })} onClick={() => setOpen(false)} />
          <button
            role="menuitem"
            onClick={signOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#F87171] hover:bg-[#F87171]/10 transition-colors"
          >
            <LogOut className="w-4 h-4" /> {pick(locale, { en: 'Sign out', vi: 'Đăng xuất', zh: '退出登录' })}
          </button>
        </div>
      )}
    </div>
  );
}

function MenuItem({
  href,
  icon: Icon,
  label,
  onClick,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onClick}
      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[#F8FAFC] hover:bg-[#1A2540] transition-colors"
    >
      <Icon className="w-4 h-4 text-[#94A3B8]" />
      <span>{label}</span>
    </Link>
  );
}

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const sizeClass = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-24 h-24 text-3xl',
  }[size];
  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} shrink-0 rounded-full bg-[#FF9F1C] text-[#0B1220] font-bold flex items-center justify-center shadow-md`}
    >
      {initialsOf(name)}
    </div>
  );
}
