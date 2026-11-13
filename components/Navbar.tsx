'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Menu, X } from 'lucide-react';
import { BRAND } from '@/config/brand';
import AuthMenu from '@/components/AuthMenu';
import { useSession } from '@/hooks/use-session';
import { CREDITS_EVENT } from '@/lib/credits-events';
import TokenMeter from '@/components/tokens/TokenMeter';
import { isTokenBreakdown, type TokenBreakdown } from '@/lib/tokens/types';
import { clearTokenSnapshot, readTokenSnapshot, writeTokenSnapshot } from '@/lib/tokens/cache';

/** Làm mới số dư token định kỳ để thấy token hồi trong ngày */
const TOKEN_REFRESH_MS = 60_000;

/** Thứ tự theo luồng làm việc: ảnh → lookbook → video, sau đó là gói dùng thử và thông tin. */
const NAV_LINKS = [
  { href: '/image', label: 'Tạo ảnh' },
  { href: '/lookbook', label: 'Lookbook' },
  { href: '/voice', label: 'Giọng nói' },
  { href: '/create', label: 'Tạo video' },
  { href: '/create/free', label: 'Miễn phí' },
  { href: '/products', label: 'Sản phẩm' },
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

/** Khung chờ đúng kích thước khối token, để thanh điều hướng không bị nhảy khi số dư tới. */
function TokenMeterSkeleton() {
  return (
    <>
      <div aria-hidden className="hidden xl:block w-[240px] h-12 rounded-2xl bg-[#121B2E] border border-[#26324D] animate-pulse" />
      <div aria-hidden className="xl:hidden w-[88px] h-[34px] rounded-full bg-[#121B2E] border border-[#26324D] animate-pulse" />
    </>
  );
}

export default function Navbar({ currentCredits }: NavbarProps = {}) {
  const pathname = usePathname();
  const { user, loading } = useSession();
  const [tokens, setTokens] = useState<TokenBreakdown | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const userId = user?.id ?? null;
  const balance = tokens?.balance ?? currentCredits ?? null;

  // Mỗi lần gọi được đánh số theo thứ tự. Chỉ áp dụng phản hồi có số lớn hơn phản hồi đã áp dụng,
  // nên một phản hồi cũ đến muộn không ghi đè số dư mới hơn.
  const issuedRef = useRef(0);
  const appliedRef = useRef(0);
  const activeUserRef = useRef<string | null>(null);

  const refreshTokens = useCallback(() => {
    const uid = activeUserRef.current;
    if (!uid) return;
    const issued = ++issuedRef.current;
    fetch('/api/tokens', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        if (!isTokenBreakdown(d)) return;
        if (activeUserRef.current !== uid) return; // đã đổi tài khoản trong lúc chờ
        if (issued < appliedRef.current) return; // đã có phản hồi mới hơn
        appliedRef.current = issued;
        setTokens(d);
        writeTokenSnapshot(uid, d);
      })
      .catch(() => undefined); // lỗi mạng: giữ số đang hiện, không xóa về trống
  }, []);

  // Đổi tài khoản: hiện ngay số đã lưu của đúng tài khoản đó
  useEffect(() => {
    activeUserRef.current = userId;
    appliedRef.current = 0;
    if (!userId) {
      setTokens(null);
      return;
    }
    setTokens(readTokenSnapshot(userId));
  }, [userId]);

  // Đăng xuất xong (đã biết trạng thái, không còn người dùng): xóa bộ nhớ tạm
  useEffect(() => {
    if (!loading && !user) clearTokenSnapshot();
  }, [loading, user]);

  // Tải số mới khi đổi tài khoản và khi đổi trang
  useEffect(() => {
    refreshTokens();
  }, [userId, pathname, refreshTokens]);

  // Làm mới khi có tác vụ mới, khi quay lại tab, và định kỳ
  useEffect(() => {
    if (!userId) return;
    window.addEventListener(CREDITS_EVENT, refreshTokens);
    window.addEventListener('focus', refreshTokens);
    const timer = window.setInterval(refreshTokens, TOKEN_REFRESH_MS);
    return () => {
      window.removeEventListener(CREDITS_EVENT, refreshTokens);
      window.removeEventListener('focus', refreshTokens);
      window.clearInterval(timer);
    };
  }, [userId, refreshTokens]);

  const closeMobile = () => setMobileOpen(false);

  const meter = user
    ? balance !== null
      ? <TokenMeter balance={balance} plan={tokens?.plan ?? null} permanent={tokens?.permanent ?? null} />
      : <TokenMeterSkeleton />
    : null;

  return (
    <header className="sticky top-0 z-50 bg-[#0D1421]/95 backdrop-blur-md border-b border-white/[0.06]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 xl:px-8 h-16 flex items-center justify-between gap-6">
        <Link href="/" aria-label={`${BRAND.name} - Trang chủ`} className="flex items-center shrink-0 rounded-lg p-1 focus-visible:ring-2 focus-visible:ring-[#FF9F1C] hover:opacity-90 transition-opacity">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-full.png" alt="" className="hidden sm:block h-8 w-auto" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.png" alt="" className="sm:hidden h-9 w-auto" />
        </Link>

        <nav className="hidden xl:flex items-center gap-1 text-[13px] font-medium whitespace-nowrap">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap px-3 py-2 rounded-lg transition-colors ${
                  active
                    ? 'text-[#FF9F1C] bg-[#FF9F1C]/10 ring-1 ring-inset ring-[#FF9F1C]/25'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.05]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden xl:flex items-center gap-3 shrink-0">
          {meter}
          <Link href="/create" className="btn-primary btn-sm whitespace-nowrap">
            <Sparkles className="w-4 h-4" />
            <span>Tạo video ngay</span>
          </Link>
          <AuthMenu />
        </div>

        <div className="flex xl:hidden items-center gap-2">
          {meter}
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
        <div className="xl:hidden border-t border-[#26324D] bg-[#0D1421] px-4 pt-3 pb-6 space-y-2">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMobile}
                className={`block px-3 py-2.5 rounded-xl text-base font-medium ${
                  active ? 'bg-[#FF9F1C]/10 text-[#FF9F1C]' : 'text-[#F8FAFC] hover:bg-white/[0.05]'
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
