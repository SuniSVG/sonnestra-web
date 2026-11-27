'use client';

import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { InShellContext } from '@/components/shell/InShell';
import Link from '@/components/i18n/LocalizedLink';
import { usePathname } from 'next/navigation';
import { stripLocalePrefix } from '@/components/i18n/LocalizedLink';
import { Sparkles, Menu, X } from 'lucide-react';
import { BRAND } from '@/config/brand';
import AuthMenu from '@/components/AuthMenu';
import { LocaleSwitch, useT } from '@/components/i18n/LocaleProvider';
import type { MessageKey } from '@/lib/i18n/messages';
import ChodevBadge from '@/components/ChodevBadge';
import SpeedTestBadge from '@/components/SpeedTestBadge';
import { useSession } from '@/hooks/use-session';
import { CREDITS_EVENT } from '@/lib/credits-events';
import TokenMeter from '@/components/tokens/TokenMeter';
import { isTokenBreakdown, type TokenBreakdown } from '@/lib/tokens/types';
import { clearTokenSnapshot, readTokenSnapshot, writeTokenSnapshot } from '@/lib/tokens/cache';
import { readRegenSeen, regenGain, writeRegenSeen } from '@/lib/tokens/regen';

/** Thời gian hiện thông báo token hồi trước khi tự tắt (ms) */
const REGEN_NOTICE_MS = 8000;

/** Làm mới số dư token định kỳ để thấy token hồi trong ngày */
const TOKEN_REFRESH_MS = 60_000;

/** Thứ tự theo luồng làm việc: ảnh → video, sau đó là gói dùng thử và thông tin. */
const NAV_LINKS: Array<{ href: string; labelKey: MessageKey }> = [
  { href: '/image', labelKey: 'nav.createImage' },
  { href: '/voice', labelKey: 'nav.voice' },
  { href: '/create', labelKey: 'nav.createVideo' },
  { href: '/create/free', labelKey: 'nav.free' },
  { href: '/products', labelKey: 'nav.products' },
  { href: '/pricing', labelKey: 'nav.pricing' },
  { href: '/updates', labelKey: 'nav.updates' },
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
  const pathname = stripLocalePrefix(usePathname());
  const { user, loading } = useSession();
  const [tokens, setTokens] = useState<TokenBreakdown | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [regenNotice, setRegenNotice] = useState<{ amount: number; key: number } | null>(null);
  const inShell = useContext(InShellContext);
  const t = useT();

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
        // Báo khi token hồi tăng so với lần xem trước (mỗi đợt hồi chỉ báo một lần)
        const { gain, next } = regenGain(readRegenSeen(), uid, d.plan);
        if (next) writeRegenSeen(next);
        if (gain > 0) setRegenNotice({ amount: gain, key: Date.now() });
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

  // Tự tắt thông báo hồi token sau một lúc
  useEffect(() => {
    if (!regenNotice) return;
    const t = window.setTimeout(() => setRegenNotice(null), REGEN_NOTICE_MS);
    return () => window.clearTimeout(t);
  }, [regenNotice]);

  if (inShell) return null; // Trong AppShell: thanh điều hướng do shell đảm nhiệm

  const meter = user
    ? balance !== null
      ? <TokenMeter balance={balance} plan={tokens?.plan ?? null} permanent={tokens?.permanent ?? null} />
      : <TokenMeterSkeleton />
    : null;

  return (
    <>
    <header className="sticky top-0 z-50 bg-[#0D1421]/95 backdrop-blur-md border-b border-white/[0.06]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 xl:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" aria-label={`${BRAND.name} - Trang chủ`} className="flex items-center shrink-0 rounded-lg p-1 focus-visible:ring-2 focus-visible:ring-[#FF9F1C] hover:opacity-90 transition-opacity">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-full.png" alt="" width={640} height={101} className="hidden sm:block h-8 w-auto" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.png" alt="" width={161} height={128} className="sm:hidden h-9 w-auto" />
        </Link>

        <nav className="hidden xl:flex items-center gap-0.5 2xl:gap-1 text-[13px] font-medium whitespace-nowrap min-w-0">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap px-2 2xl:px-3 py-2 rounded-lg transition-colors ${
                  active
                    ? 'text-[#FF9F1C] bg-[#FF9F1C]/10 ring-1 ring-inset ring-[#FF9F1C]/25'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.05]'
                }`}
              >
                {t(link.labelKey)}
              </Link>
            );
          })}
        </nav>

        {/* Chưa đăng nhập: huy hiệu Chợ Dev nằm giữa menu và nút đăng nhập */}
        {!loading && !user && (
          <div className="hidden 2xl:flex flex-1 justify-center min-w-0">
            <div className="flex items-center gap-2">
              <ChodevBadge />
              <SpeedTestBadge />
            </div>
          </div>
        )}

        <div className="hidden xl:flex items-center gap-2 2xl:gap-3 shrink-0">
          {meter}
          <Link href="/create" title={t('nav.createNow')} aria-label={t('nav.createNow')} className="btn-primary btn-sm whitespace-nowrap">
            <Sparkles className="w-4 h-4" />
            <span className="hidden 2xl:inline">{t('nav.createNow')}</span>
          </Link>
          <LocaleSwitch />
          <AuthMenu />
        </div>

        <div className="flex xl:hidden items-center gap-2">
          {meter}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 text-[#94A3B8] hover:text-[#F8FAFC] rounded-lg focus:outline-none"
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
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
                {t(link.labelKey)}
              </Link>
            );
          })}
          <div className="pt-3 mt-2 border-t border-[#26324D] space-y-3">
            <Link href="/create" onClick={closeMobile} className="btn-primary w-full">
              <Sparkles className="w-4 h-4" />
              <span>{t('nav.createNow')}</span>
            </Link>
            <LocaleSwitch />
            <AuthMenu variant="mobile" onNavigate={closeMobile} />
          </div>
        </div>
      )}
    </header>
    {regenNotice && (
      <div
        key={regenNotice.key}
        role="status"
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[60] flex items-start gap-3 max-w-[340px] rounded-xl bg-[#111A2D] border border-[#34D399]/40 shadow-2xl shadow-black/50 pl-4 pr-2 py-3"
      >
        <Sparkles className="w-4 h-4 mt-0.5 shrink-0 text-[#34D399]" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-[#34D399]">
            +{regenNotice.amount.toLocaleString('vi-VN')} token hồi
          </p>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Đã cộng vào số dư. Token hồi được dùng trước token nạp thêm.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRegenNotice(null)}
          aria-label="Đóng thông báo"
          className="p-1 rounded-md text-[#64748B] hover:text-[#F8FAFC] hover:bg-white/[0.05]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    )}
    </>
  );
}
