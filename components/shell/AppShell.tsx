'use client';

import React, { useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { usePathname } from 'next/navigation';
import { stripLocalePrefix } from '@/components/i18n/LocalizedLink';
import {
  Home, Video, Image as ImageIcon, Mic, FileText, Gift, LayoutGrid, Megaphone, Clapperboard, Tag, Sparkles,
  User, Settings, PlayCircle, Menu, X, ChevronsLeft, ChevronsRight, ChevronDown, type LucideIcon, Languages, Music, Grid3x3, Share2, Eraser, ImageDown,
  MessageCircle, MessagesSquare, Hash, AtSign, FlaskConical, MessageSquare,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useSession } from '@/hooks/use-session';
import AuthMenu from '@/components/AuthMenu';
import ChodevBadge from '@/components/ChodevBadge';
import TokenMeter from '@/components/tokens/TokenMeter';
import { InShellContext } from '@/components/shell/InShell';
import { LocaleSwitch, useT } from '@/components/i18n/LocaleProvider';
import { isTokenBreakdown, type TokenBreakdown } from '@/lib/tokens/types';
import type { MessageKey } from '@/lib/i18n/messages';

interface NavItem {
  href: string;
  labelKey: MessageKey;
  icon: LucideIcon;
  /** Hiện nhãn "Mới" cho tính năng vừa ra mắt. */
  isNew?: boolean;
  /** Chỉ hiện khi server bật tính năng và người xem là admin (do layout truyền xuống). */
  adminOnly?: boolean;
}

interface NavGroup {
  /** Không có nhãn: mục đứng riêng ở đầu menu. */
  labelKey?: MessageKey;
  /** Nhóm có mở sẵn khi chưa có lựa chọn nào của người dùng không. */
  defaultOpen: boolean;
  items: NavItem[];
}

/** Điều hướng theo luồng làm việc: trang chủ, tạo nội dung, thư viện, rồi các trang phụ. */
const GROUPS: NavGroup[] = [
  {
    defaultOpen: true,
    items: [{ href: '/', labelKey: 'nav.home', icon: Home }],
  },
  {
    defaultOpen: true,
    items: [{ href: '/pixel', labelKey: 'nav.pixel', icon: Grid3x3, isNew: true }],
  },
  {
    defaultOpen: true,
    items: [{ href: '/sources', labelKey: 'nav.sources', icon: Share2, isNew: true }],
  },
  {
    labelKey: 'nav.groupCreate',
    defaultOpen: true,
    items: [
      { href: '/create', labelKey: 'nav.createVideo', icon: Video },
      { href: '/image', labelKey: 'nav.createImage', icon: ImageIcon },
      { href: '/voice', labelKey: 'nav.voice', icon: Mic },
      { href: '/script', labelKey: 'nav.script', icon: FileText },
      { href: '/minimal-ads', labelKey: 'nav.minimalAds', icon: Clapperboard },
      { href: '/affiliate', labelKey: 'nav.affiliate', icon: Megaphone, isNew: true },
      { href: '/music', labelKey: 'nav.music', icon: Music, isNew: true },
      { href: '/translate', labelKey: 'nav.translate', icon: Languages, isNew: true },
      { href: '/character', labelKey: 'nav.character', icon: User, isNew: true },
      { href: '/create/free', labelKey: 'nav.freeTrial', icon: Gift },
      { href: '/progen', labelKey: 'nav.progen', icon: FlaskConical, adminOnly: true },
      { href: '/artes-chat', labelKey: 'nav.artesChat', icon: MessageSquare },
    ],
  },
  {
    labelKey: 'nav.groupSimulate',
    defaultOpen: true,
    items: [
      { href: '/simulate/zalo', labelKey: 'nav.simZalo', icon: MessageCircle },
      { href: '/simulate/messenger', labelKey: 'nav.simMessenger', icon: MessagesSquare },
      { href: '/simulate/discord', labelKey: 'nav.simDiscord', icon: Hash },
      { href: '/simulate/threads', labelKey: 'nav.simThreads', icon: AtSign },
    ],
  },
  {
    labelKey: 'nav.groupLibrary',
    defaultOpen: true,
    items: [
      { href: '/dashboard', labelKey: 'nav.myJobs', icon: LayoutGrid },
    ],
  },
  {
    labelKey: 'nav.groupPublic',
    defaultOpen: true,
    items: [
      { href: '/videos', labelKey: 'nav.publicVideos', icon: PlayCircle },
      { href: '/hongguo', labelKey: 'nav.hongguo', icon: Clapperboard },
    ],
  },
  {
    labelKey: 'nav.groupTools',
    defaultOpen: true,
    items: [
      { href: '/watermark', labelKey: 'nav.watermark', icon: Eraser, isNew: true },
      { href: '/image-compressor', labelKey: 'nav.imageCompressor', icon: ImageDown },
    ],
  },
  {
    labelKey: 'nav.groupMore',
    defaultOpen: false,
    items: [
      { href: '/products', labelKey: 'nav.products', icon: Megaphone },
      { href: '/pricing', labelKey: 'nav.pricing', icon: Tag },
      { href: '/updates', labelKey: 'nav.updates', icon: Sparkles },
      { href: '/profile', labelKey: 'nav.profile', icon: User },
      { href: '/settings', labelKey: 'nav.settings', icon: Settings },
    ],
  },
];

const NAV_STORAGE_KEY = 'sonnestra.nav.v1';

interface NavStored {
  collapsed: boolean;
  /** Nhóm người dùng đã bấm mở/đóng. Nhóm không có trong đây dùng defaultOpen. */
  groups: Record<string, boolean>;
}

const NAV_DEFAULT: NavStored = { collapsed: false, groups: {} };

/** Lưu trạng thái menu trên trình duyệt. Đọc sau khi mount để không lệch khi render phía server. */
function useNavState(): [NavStored, (fn: (prev: NavStored) => NavStored) => void] {
  const [state, setState] = useState<NavStored>(NAV_DEFAULT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NAV_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<NavStored>;
        setState({
          collapsed: parsed.collapsed === true,
          groups: parsed.groups && typeof parsed.groups === 'object' ? parsed.groups : {},
        });
      }
    } catch {
      /* dữ liệu hỏng thì dùng mặc định */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* trình duyệt chặn lưu trữ: vẫn hoạt động, chỉ không nhớ */
    }
  }, [state, ready]);

  return [state, setState];
}

/** /create không sáng khi đang ở /create/free (mục riêng). */
function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/create') return pathname === '/create';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({ item, active, collapsed, onNavigate }: { item: NavItem; active: boolean; collapsed: boolean; onNavigate?: () => void }) {
  const t = useT();
  const Icon = item.icon;
  const label = t(item.labelKey);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={`group relative flex items-center rounded-lg text-[13px] transition-colors ${
        collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-2.5 py-1.5'
      } ${active ? 'bg-[#1A2540] text-[#F8FAFC]' : 'text-[#94A3B8] hover:bg-[#121B2E] hover:text-[#F8FAFC]'}`}
    >
      {active && <span aria-hidden className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#34D399]" />}
      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#34D399]' : ''}`} />
      {!collapsed && <span className="truncate">{label}</span>}
      {!collapsed && item.isNew && <NewBadge />}
    </Link>
  );
}

function NewBadge() {
  const t = useT();
  return (
    <span className="ml-auto rounded-full bg-[#34D399]/15 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-[#6EE7B7]">
      {t('nav.new')}
    </span>
  );
}

/** Lọc các mục chỉ dành cho admin khi không được phép hiện. */
function visibleGroups(showProgen: boolean): NavGroup[] {
  return GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.adminOnly || showProgen) }));
}

function SidebarNav({
  pathname,
  collapsed,
  state,
  onToggleGroup,
  onNavigate,
  showProgen,
}: {
  pathname: string;
  collapsed: boolean;
  state: NavStored;
  onToggleGroup?: (key: string, open: boolean) => void;
  onNavigate?: () => void;
  showProgen: boolean;
}) {
  const t = useT();

  return (
    <nav aria-label={t('nav.mainLabel')} className={collapsed ? 'flex flex-col gap-1' : 'flex flex-col gap-3'}>
      {visibleGroups(showProgen).map((group, gi) => {
        const key = group.labelKey ?? `top-${gi}`;
        const hasActive = group.items.some((i) => isActive(pathname, i.href));

        // Chế độ thu gọn: chỉ icon, nhóm cách nhau bằng đường kẻ
        if (collapsed) {
          return (
            <div key={key} className={`flex flex-col gap-1 ${gi > 0 ? 'mt-1 border-t border-[#1E293B] pt-2' : ''}`}>
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} collapsed onNavigate={onNavigate} />
              ))}
            </div>
          );
        }

        // Nhóm không có nhãn (trang chủ): không có tiêu đề, không thu gọn được
        if (!group.labelKey) {
          return (
            <div key={key} className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} collapsed={false} onNavigate={onNavigate} />
              ))}
            </div>
          );
        }

        const stored = state.groups[key];
        const open = stored ?? (group.defaultOpen || hasActive);
        const panelId = `nav-group-${key}`;

        return (
          <div key={key} className="flex flex-col gap-0.5">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => onToggleGroup?.(key, !open)}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] hover:text-[#94A3B8]"
            >
              {t(group.labelKey)}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? '' : '-rotate-90'}`} />
            </button>
            {open && (
              <div id={panelId} className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} collapsed={false} onNavigate={onNavigate} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link href="/" className={`flex min-w-0 items-center gap-2.5 rounded-lg px-1.5 py-1 ${collapsed ? 'justify-center' : ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.png" alt="" aria-hidden className="h-7 w-auto shrink-0" />
      {!collapsed && <span className="truncate text-sm font-extrabold tracking-wide">{BRAND.name}</span>}
    </Link>
  );
}

/**
 * Khung ứng dụng sau đăng nhập: thanh bên (thu gọn được), thanh trên có số dư token,
 * và vùng nội dung. Không thay đổi logic của các trang bên trong.
 */
export default function AppShell({ children, showProgen = false }: { children: React.ReactNode; showProgen?: boolean }) {
  const pathname = stripLocalePrefix(usePathname());
  const { user, loading } = useSession();
  const t = useT();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tokens, setTokens] = useState<TokenBreakdown | null>(null);
  const [nav, setNav] = useNavState();

  const collapsed = nav.collapsed;
  const toggleCollapsed = () => setNav((p) => ({ ...p, collapsed: !p.collapsed }));
  const toggleGroup = (key: string, open: boolean) => setNav((p) => ({ ...p, groups: { ...p.groups, [key]: open } }));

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
        {/* Thanh bên cố định trên máy tính: đầu cố định, menu cuộn, chân có nút thu gọn */}
        <aside
          className={`hidden md:flex fixed left-0 top-0 z-30 h-screen flex-col border-r border-[#1E293B] bg-[#0B1220] transition-[width] duration-200 ${
            collapsed ? 'w-16' : 'w-60'
          }`}
        >
          <div className={`flex h-14 shrink-0 items-center px-3 ${collapsed ? 'justify-center' : ''}`}>
            <Brand collapsed={collapsed} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3 [scrollbar-width:thin]">
            <SidebarNav pathname={pathname} collapsed={collapsed} state={nav} onToggleGroup={toggleGroup} showProgen={showProgen} />
          </div>
          <div className="shrink-0 border-t border-[#1E293B] p-2">
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              className={`flex w-full items-center rounded-lg text-xs text-[#64748B] hover:bg-[#121B2E] hover:text-[#CBD5E1] ${
                collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-2.5 py-2'
              }`}
            >
              {collapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
              {!collapsed && <span>{t('nav.collapseSidebar')}</span>}
            </button>
          </div>
        </aside>

        {/* Menu trượt trên điện thoại */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <button
              type="button"
              aria-label={t('nav.closeMenu')}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/60"
            />
            <div className="absolute left-0 top-0 flex h-full w-64 flex-col border-r border-[#1E293B] bg-[#0B1220]">
              <div className="flex h-14 shrink-0 items-center justify-between px-3">
                <Brand collapsed={false} />
                <button type="button" aria-label={t('nav.closeMenu')} onClick={() => setDrawerOpen(false)} className="p-2 text-[#94A3B8]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3">
                <SidebarNav pathname={pathname} collapsed={false} state={nav} onToggleGroup={toggleGroup} onNavigate={() => setDrawerOpen(false)} showProgen={showProgen} />
              </div>
            </div>
          </div>
        )}

        <div className={`min-w-0 transition-[padding] duration-200 ${collapsed ? 'md:pl-16' : 'md:pl-60'}`}>
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0A0F1A]/90 px-4 backdrop-blur">
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                aria-label={t('nav.openMenu')}
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-[#26324D] p-2 text-[#CBD5E1]"
              >
                <Menu className="w-4 h-4" />
              </button>
              <Link href="/" className="text-sm font-extrabold">
                {BRAND.name}
              </Link>
            </div>

            <div className="ml-auto flex items-center gap-2">
              {/* Đã đăng nhập: huy hiệu Chợ Dev nằm sát bên trái phần token (màn hình đủ rộng) */}
              {user && (
                <div className="hidden xl:flex">
                  <ChodevBadge fitToParent={false} />
                </div>
              )}
              {user && tokens && (
                <TokenMeter balance={tokens.balance} plan={tokens.plan} permanent={tokens.permanent} />
              )}
              <LocaleSwitch />
              <Link href="/pricing" className="hidden sm:inline-flex btn-secondary btn-sm">
                {t('nav.upgrade')}
              </Link>
              {!loading && !user && (
                <Link href={`/auth/login?next=${encodeURIComponent(pathname)}`} className="btn-primary btn-sm">
                  {t('nav.login')}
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
