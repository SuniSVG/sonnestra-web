'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Video, Coins, Menu, X } from 'lucide-react';
import { BRAND } from '@/config/brand';
import AuthMenu from '@/components/AuthMenu';
import { useSession } from '@/hooks/use-session';
import { CREDITS_EVENT } from '@/lib/credits-events';

const NAV_LINKS = [
  { href: '/', label: 'Trang chủ' },
  { href: '/products', label: 'Sản phẩm' },
  { href: '/create', label: 'Tạo video' },
  { href: '/lookbook', label: 'Lookbook' },
  { href: '/create/free', label: 'Miễn phí' },
  { href: '/pricing', label: 'Bảng giá' },
  { href: '/updates', label: 'Cập nhật' },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  // /create không được sáng khi đang ở /create/free (tab riêng)
  if (href === '/create') return pathname === '/create';
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface NavbarProps {
  /** Số dư ban đầu nếu trang đã có sẵn (ví dụ dashboard). */
  currentCredits?: number;
}

export default function Navbar({ currentCredits }: NavbarProps = {}) {
  const pathname = usePathname();
  const { user } = useSession();
  const [credits, setCredits] = useState<number | null>(currentCredits ?? null);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Số dư credit chỉ tải khi đã đăng nhập
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetch('/api/jobs')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && typeof d.balance === 'number') setCredits(d.balance);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user, pathname]);

  // Nhận số dư mới ngay khi có tác vụ được tạo hoặc hoàn credit
  useEffect(() => {
    const onChange = (e: Event) => setCredits((e as CustomEvent<number>).detail);
    window.addEventListener(CREDITS_EVENT, onChange);
    return () => window.removeEventListener(CREDITS_EVENT, onChange);
  }, []);

  // Tải lại số dư khi quay lại tab (ví dụ sau khi nạp tiền ở tab khác)
  useEffect(() => {
    if (!user) return;
    const refresh = () => {
      fetch('/api/jobs')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && typeof d.balance === 'number') setCredits(d.balance);
        })
        .catch(() => undefined);
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [user]);

  const closeMobile = () => setMobileOpen(false);

  const creditPill = user && credits !== null && (
    <Link
      href="/pricing"
      className="flex items-center gap-2 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] px-3 py-1.5 rounded-full text-sm transition-colors group"
      title="Số dư credit hiện tại. Nhấn để nạp thêm."
    >
      <Coins className="w-4 h-4 text-[#FF9F1C]" />
      <span className="font-semibold text-[#FF9F1C]">{credits}</span>
      <span className="text-xs text-[#94A3B8] hidden xl:inline">credits</span>
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 bg-[#0B1220]/80 backdrop-blur-xl border-b border-[#26324D]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group rounded-lg p-1 shrink-0 focus-visible:ring-2 focus-visible:ring-[#FF9F1C]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF9F1C] to-[#FFB347] flex items-center justify-center text-[#0B1220] shadow-lg shadow-[#FF9F1C]/20 group-hover:scale-105 transition-transform">
            <Video className="w-5 h-5 fill-current" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-xl tracking-tight text-[#F8FAFC] leading-tight">{BRAND.name}</span>
            <span className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-medium -mt-0.5">AI Video Platform</span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1 text-sm font-medium">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`px-3.5 py-1.5 rounded-full transition-colors ${
                  active
                    ? 'bg-[#1A2540] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121B2E]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
          {creditPill}
          <Link href="/create" className="btn-primary btn-sm">
            <Sparkles className="w-4 h-4" />
            <span>Tạo video ngay</span>
          </Link>
          <AuthMenu />
        </div>

        <div className="flex lg:hidden items-center gap-2">
          {creditPill}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 text-[#94A3B8] hover:text-[#F8FAFC] rounded-lg focus:outline-none"
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#26324D] bg-[#0B1220]/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMobile}
                className={`block px-3 py-2.5 rounded-xl text-base font-medium ${
                  active ? 'bg-[#1A2540] text-[#FF9F1C]' : 'text-[#F8FAFC] hover:bg-[#121B2E]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <div className="pt-3 mt-2 border-t border-[#26324D] space-y-3">
            <Link href="/create" onClick={closeMobile} className="btn-primary w-full">
              <Sparkles className="w-4 h-4" />
              <span>Tạo video ngay</span>
            </Link>
            <AuthMenu variant="mobile" onNavigate={closeMobile} />
          </div>
        </div>
      )}
    </header>
  );
}
