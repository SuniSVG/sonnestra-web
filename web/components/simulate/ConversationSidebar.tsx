'use client';

import { useState } from 'react';
import {
  BellOff,
  CheckCheck,
  ChevronDown,
  MoreHorizontal,
  Pin,
  Search,
  Tag,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Conversation, LabelCategory } from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

interface ConversationSidebarProps {
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  onOpenAddFriend: () => void;
  onOpenCreateGroup: () => void;
  onTogglePinConversation: (id: string) => void;
  onToggleMuteConversation: (id: string) => void;
  onMarkAsRead: (id: string) => void;
  onDeleteConversation: (id: string) => void;
}

const CATEGORIES: LabelCategory[] = [
  'Tất cả',
  'Công việc',
  'Cộng đồng',
  'Bạn bè',
  'Ưu tiên',
];

export function ConversationSidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onOpenAddFriend,
  onOpenCreateGroup,
  onTogglePinConversation,
  onToggleMuteConversation,
  onMarkAsRead,
  onDeleteConversation,
}: ConversationSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');
  const [categoryFilter, setCategoryFilter] = useState<LabelCategory>('Tất cả');
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [openMenuConvId, setOpenMenuConvId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredConversations = conversations
    .filter((conv) => {
      if (filterTab === 'unread' && conv.unreadCount === 0) return false;
      if (categoryFilter !== 'Tất cả' && conv.category !== categoryFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      const inName = conv.name.toLowerCase().includes(normalizedQuery);
      const inLast = conv.lastMessageText.toLowerCase().includes(normalizedQuery);
      const inMsgs = conv.messages.some((m) =>
        (m.text ?? '').toLowerCase().includes(normalizedQuery)
      );
      return inName || inLast || inMsgs;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.lastActivityAt - a.lastActivityAt;
    });

  const totalUnread = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  return (
    <section
      aria-label="Danh sách hội thoại"
      className="w-full md:w-[320px] lg:w-[340px] shrink-0 h-full bg-white dark:bg-slate-900 border-r border-[#e5e7eb] dark:border-slate-800 flex flex-col"
    >
      {/* Top search & quick action row */}
      <div className="px-4 pt-3.5 pb-2.5 flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7589a3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm"
            aria-label="Tìm kiếm hội thoại"
            className="w-full h-9 pl-9 pr-8 rounded-md bg-[#eaedf0] dark:bg-slate-800 text-[13.5px] text-[#081c36] dark:text-slate-100 placeholder:text-[#7589a3] focus:outline-none focus:ring-1 focus:ring-[#0068ff] focus:bg-white dark:focus:bg-slate-950 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7589a3] hover:text-[#081c36] dark:hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAddFriend}
          title="Thêm bạn"
          aria-label="Thêm bạn"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <UserPlus className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={onOpenCreateGroup}
          title="Tạo nhóm chat"
          aria-label="Tạo nhóm chat"
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <Users className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Filter tabs + category dropdown */}
      <div className="px-4 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between text-[13px]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`relative py-2.5 font-medium whitespace-nowrap transition-colors ${
              filterTab === 'all'
                ? 'text-[#0068ff] dark:text-[#38bdf8]'
                : 'text-[#7589a3] hover:text-[#081c36] dark:hover:text-slate-200'
            }`}
          >
            Tất cả
            {filterTab === 'all' && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0068ff] dark:bg-[#38bdf8] rounded-t-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setFilterTab('unread')}
            className={`relative py-2.5 font-medium whitespace-nowrap transition-colors ${
              filterTab === 'unread'
                ? 'text-[#0068ff] dark:text-[#38bdf8]'
                : 'text-[#7589a3] hover:text-[#081c36] dark:hover:text-slate-200'
            }`}
          >
            Chưa đọc{totalUnread > 0 ? ` (${totalUnread})` : ''}
            {filterTab === 'unread' && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0068ff] dark:bg-[#38bdf8] rounded-t-full" />
            )}
          </button>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowCategoryMenu((prev) => !prev)}
            className="flex items-center gap-1 py-1.5 px-2 rounded-md text-[12.5px] font-medium text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
          >
            <Tag className="w-3.5 h-3.5 text-[#7589a3]" />
            <span>{categoryFilter === 'Tất cả' ? 'Phân loại' : categoryFilter}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#7589a3]" />
          </button>

          {showCategoryMenu && (
            <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-lg shadow-lg py-1 z-30">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setShowCategoryMenu(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-[13px] hover:bg-[#f1f3f6] dark:hover:bg-slate-700 transition-colors ${
                    categoryFilter === cat
                      ? 'text-[#0068ff] dark:text-[#38bdf8] font-semibold'
                      : 'text-[#081c36] dark:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Scrollable conversation rows */}
      <div className="flex-1 overflow-y-auto divide-y divide-transparent">
        {filteredConversations.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-[#475569] dark:text-slate-300">
              Không tìm thấy hội thoại phù hợp
            </p>
            <p className="text-[12.5px] text-[#7589a3] mt-1">
              Thử đổi từ khóa tìm kiếm hoặc bỏ bộ lọc đang chọn.
            </p>
            {(searchQuery || filterTab !== 'all' || categoryFilter !== 'Tất cả') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilterTab('all');
                  setCategoryFilter('Tất cả');
                }}
                className="mt-3 px-3 py-1.5 text-[12.5px] font-medium text-[#0068ff] hover:bg-[#e5efff] dark:hover:bg-slate-800 rounded-md transition-colors"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isMenuOpen = openMenuConvId === conv.id;

            return (
              <div
                key={conv.id}
                className={`group relative flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#e5efff] dark:bg-slate-800/90'
                    : 'hover:bg-[#f3f5f8] dark:hover:bg-slate-800/50'
                }`}
                onClick={() => {
                  setOpenMenuConvId(null);
                  onSelectConversation(conv.id);
                }}
              >
                <Avatar
                  avatarKey={conv.avatarKey}
                  name={conv.name}
                  size={48}
                  online={
                    conv.type === 'direct' &&
                    conv.members.some((m) => m.id !== 'me' && m.online)
                  }
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {conv.type === 'community' && (
                        <span className="text-[11px] font-medium text-[#0068ff] dark:text-[#38bdf8] shrink-0">
                          Cộng đồng ·
                        </span>
                      )}
                      <h3 className="text-[14.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate">
                        {conv.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {conv.pinned && (
                        <Pin className="w-3 h-3 text-[#7589a3] rotate-45" />
                      )}
                      <span className="text-[12px] text-[#7589a3] tabular-nums">
                        {conv.lastMessageTime}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p
                      className={`text-[13px] truncate ${
                        conv.unreadCount > 0
                          ? 'font-medium text-[#081c36] dark:text-slate-200'
                          : 'text-[#7589a3]'
                      }`}
                    >
                      {conv.lastMessageSender && conv.type !== 'direct'
                        ? `${conv.lastMessageSender}: `
                        : ''}
                      {conv.lastMessageText}
                    </p>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {conv.muted && (
                        <BellOff className="w-3.5 h-3.5 text-[#94a3b8]" />
                      )}
                      {conv.unreadCount > 0 && (
                        <span
                          className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums text-white ${
                            conv.muted ? 'bg-[#94a3b8]' : 'bg-[#dc2626]'
                          }`}
                        >
                          {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Hover quick actions button */}
                <button
                  type="button"
                  aria-label="Tùy chọn hội thoại"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuConvId(isMenuOpen ? null : conv.id);
                  }}
                  className={`absolute right-2.5 top-2.5 w-7 h-7 rounded-md bg-white/95 dark:bg-slate-700 border border-[#e5e7eb] dark:border-slate-600 shadow-xs items-center justify-center text-[#475569] dark:text-slate-200 hover:text-[#081c36] ${
                    isMenuOpen ? 'flex' : 'hidden group-hover:flex'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {isMenuOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-2.5 top-10 w-44 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-lg shadow-lg py-1 z-40"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onTogglePinConversation(conv.id);
                        setOpenMenuConvId(null);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-700"
                    >
                      <Pin className="w-3.5 h-3.5 text-[#7589a3]" />
                      <span>{conv.pinned ? 'Bỏ ghim hội thoại' : 'Ghim hội thoại'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onToggleMuteConversation(conv.id);
                        setOpenMenuConvId(null);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-700"
                    >
                      <BellOff className="w-3.5 h-3.5 text-[#7589a3]" />
                      <span>{conv.muted ? 'Bật thông báo' : 'Tắt thông báo'}</span>
                    </button>

                    {conv.unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onMarkAsRead(conv.id);
                          setOpenMenuConvId(null);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-700"
                      >
                        <CheckCheck className="w-3.5 h-3.5 text-[#7589a3]" />
                        <span>Đánh dấu đã đọc</span>
                      </button>
                    )}

                    {conv.type !== 'cloud' && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteConversation(conv.id);
                          setOpenMenuConvId(null);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa hội thoại</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
