'use client';

import {
  CheckSquare,
  Cloud,
  Contact2,
  MessageCircle,
  Settings,
} from 'lucide-react';
import type { NavTab, ZaloUserProfile } from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

interface NavRailProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenCloud: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  profile: ZaloUserProfile;
  unreadMessagesCount: number;
  pendingRequestsCount: number;
  pendingTodosCount: number;
}

export function NavRail({
  activeTab,
  onSelectTab,
  onOpenCloud,
  onOpenProfile,
  onOpenSettings,
  profile,
  unreadMessagesCount,
  pendingRequestsCount,
  pendingTodosCount,
}: NavRailProps) {
  const navItems: {
    id: NavTab;
    label: string;
    icon: typeof MessageCircle;
    badge?: number;
  }[] = [
    {
      id: 'messages',
      label: 'Tin nhắn',
      icon: MessageCircle,
      badge: unreadMessagesCount,
    },
    {
      id: 'contacts',
      label: 'Danh bạ',
      icon: Contact2,
      badge: pendingRequestsCount,
    },
    {
      id: 'todo',
      label: 'Công việc',
      icon: CheckSquare,
      badge: pendingTodosCount,
    },
  ];

  return (
    <aside
      aria-label="Thanh điều hướng chính"
      className="w-16 shrink-0 h-full bg-[#0091ff] dark:bg-[#0b192c] border-r border-black/5 dark:border-slate-800 flex flex-col items-center justify-between py-4 select-none z-20"
    >
      <div className="flex flex-col items-center gap-3 w-full">
        <button
          type="button"
          onClick={onOpenProfile}
          title={`Tài khoản: ${profile.name}`}
          className="mb-3 rounded-full ring-2 ring-white/40 hover:ring-white transition-all focus-visible:outline-2 focus-visible:outline-white"
        >
          <Avatar
            avatarKey={profile.avatarKey}
            name={profile.name}
            size={44}
          />
        </button>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative w-12 h-12 rounded-xl flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                isActive
                  ? 'bg-[#006edc] dark:bg-[#0068ff] text-white shadow-xs'
                  : 'text-white/85 hover:bg-white/15 hover:text-white'
              }`}
            >
              <Icon className="w-6 h-6" strokeWidth={isActive ? 2.2 : 1.9} />
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dc2626] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums ring-2 ring-[#0091ff] dark:ring-[#0b192c]">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2 w-full">
        <button
          type="button"
          onClick={onOpenCloud}
          title="Cloud của tôi"
          aria-label="Cloud của tôi"
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white ${
            activeTab === 'cloud'
              ? 'bg-[#006edc] dark:bg-[#0068ff] text-white'
              : 'text-white/85 hover:bg-white/15 hover:text-white'
          }`}
        >
          <Cloud className="w-6 h-6" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Cài đặt"
          aria-label="Cài đặt"
          className="w-12 h-12 rounded-xl flex items-center justify-center text-white/85 hover:bg-white/15 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-white"
        >
          <Settings className="w-6 h-6" strokeWidth={1.9} />
        </button>
      </div>
    </aside>
  );
}
