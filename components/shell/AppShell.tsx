'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Video,
  Image as ImageIcon,
  Mic,
  FileText,
  Wand2,
  Gift,
  LayoutGrid,
  Megaphone,
  Tag,
  Sparkles,
  User,
  Settings,
  LifeBuoy,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useSession } from '@/hooks/use-session';
import AuthMenu from '@/components/AuthMenu';
import ChodevBadge from '@/components/ChodevBadge';
import TokenMeter from '@/components/tokens/TokenMeter';
import { InShellContext } from '@/components/shell/InShell';
import { isTokenBreakdown, type TokenBreakdown } from '@/lib/tokens/types';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Điều hướng theo luồng làm việc: studio, tạo nội dung, thư viện, rồi các trang phụ. */
const GROUPS: NavGroup[] = [
  {
    label: 'Studio',
    items: [{ href: '/', label: 'Trang chủ', icon: Home }],
  },
  {
    label: 'Tạo',
    items: [
      { href: '/create', label: 'Tạo video', icon: Video },
      { href: '/image', label: 'Tạo ảnh', icon: ImageIcon },
      { href: '/voice', label: 'Giọng nói', icon: Mic },
      { href: '/script', label: 'Kịch bản', icon: FileText },
      { href: '/prompt', label: 'Nâng cấp prompt', icon: Wand2 },
      { href: '/create/free', label: 'Dùng thử miễn phí', icon: Gift },
    ],
  },
  {
    label: 'Thư viện',
    items: [{ href: '/dashboard', label: 'Tác vụ của tôi', icon: LayoutGrid }],
  },
  {
    label: 'Khác',
    items: [
      { href: '/products', label: 'Sản phẩm', icon: Megaphone },
      { href: '/pricing', label: 'Bảng giá', icon: Tag },
      { href: '/updates', label: 'Cập nhật', icon: Sparkles },
      { href: '/profile', label: 'Hồ sơ', icon: User },
      { href: '/settings', label: 'Cài đặt', icon: Settings },
      { href: '/contact', label: 'Hỗ trợ', icon: LifeBuoy },
    ],
  },
];

/** /create không sáng khi đang ở /create/free (mục riêng). */
function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/create') return pathname === '/create';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Điều hướng chính" className="flex flex-col gap-5">
      {GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">{group.label}</p>
          {group.items.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  active
                    ? 'bg-[#1A2540] text-[#F8FAFC] border border-[#34D399]/30'
                    : 'text-[#94A3B8] hover:bg-[#121B2E] hover:text-[#F8FAFC] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#34D399]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-3 py-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.png" alt="" aria-hidden className="h-8 w-auto" />
      <span className="text-sm font-extrabold tracking-wide">{BRAND.name}</span>
    </Link>
  );
}

/**
 * Khung ứng dụng sau đăng nhập: thanh bên cố định, thanh trên có số dư token,
 * và vùng nội dung. Không thay đổi logic của các trang bên trong.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useSession();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tokens, setTokens] = useState<TokenBreakdown | null>(null);

  // Đóng menu di động khi đổi trang
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Số dư token: tải khi có người dùng, làm mới mỗi phút
  useEffect(() => {
    if (!user) {
      setTokens(null);
      return;
    }
    let alive = true;
    const load = () =>
      fetch('/api/tokens', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: unknown) => {
          if (alive && isTokenBreakdown(d)) setTokens(d);
        })
        .catch(() => {
          /* giữ số dư cũ nếu lỗi mạng */
        });
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [user]);

  return (
    <InShellContext.Provider value={true}>
      <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
        {/* Thanh bên cố định trên máy tính */}
        <aside className="hidden md:flex fixed left-0 top-0 z-30 h-screen w-60 flex-col gap-4 overflow-y-auto border-r border-[#1E293B] bg-[#0B1220] p-4">
          <Brand />
          <SidebarNav pathname={pathname} />
        </aside>

        {/* Menu trượt trên điện thoại */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <button
              type="button"
              aria-label="Đóng menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/60"
            />
            <div className="absolute left-0 top-0 flex h-full w-64 flex-col gap-4 overflow-y-auto border-r border-[#1E293B] bg-[#0B1220] p-4">
              <div className="flex items-center justify-between">
                <Brand />
                <button type="button" aria-label="Đóng" onClick={() => setDrawerOpen(false)} className="p-2 text-[#94A3B8]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <SidebarNav pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            </div>
          </div>
        )}

        <div className="md:pl-60 min-w-0">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0A0F1A]/90 px-4 backdrop-blur">
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                aria-label="Mở menu"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-[#26324D] p-2 text-[#CBD5E1]"
              >
                <Menu className="w-4 h-4" />
              </button>
              <Link href="/" className="text-sm font-extrabold">
                {BRAND.name}
              </Link>
            </div>

            {/* Đã đăng nhập: huy hiệu Chợ Dev ở giữa thanh trên (màn hình đủ rộng) */}
            {user && (
              <div className="hidden min-w-0 flex-1 justify-center xl:flex">
                <ChodevBadge />
              </div>
            )}

            <div className="ml-auto flex items-center gap-2">
              {user && tokens && (
                <TokenMeter balance={tokens.balance} plan={tokens.plan} permanent={tokens.permanent} />
              )}
              <Link href="/pricing" className="hidden sm:inline-flex btn-secondary btn-sm">
                Nâng cấp
              </Link>
              {!loading && !user && (
                <Link href={`/auth/login?next=${encodeURIComponent(pathname)}`} className="btn-primary btn-sm">
                  Đăng nhập
                </Link>
              )}
              <AuthMenu variant="desktop" />
            </div>
          </header>

          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </InShellContext.Provider>
  );
}
