'use client';

import { useState } from 'react';
import {
  Check,
  MessageCircle,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  ContactPerson,
  Conversation,
  FriendRequest,
} from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

interface ContactsViewProps {
  contacts: ContactPerson[];
  conversations: Conversation[];
  friendRequests: FriendRequest[];
  onStartDirectChat: (contactId: string) => void;
  onSelectGroupChat: (conversationId: string) => void;
  onAcceptRequest: (requestId: string) => void;
  onDeclineRequest: (requestId: string) => void;
  onOpenAddFriend: () => void;
}

type ContactSubTab = 'friends' | 'groups' | 'requests';

export function ContactsView({
  contacts,
  conversations,
  friendRequests,
  onStartDirectChat,
  onSelectGroupChat,
  onAcceptRequest,
  onDeclineRequest,
  onOpenAddFriend,
}: ContactsViewProps) {
  const [subTab, setSubTab] = useState<ContactSubTab>('friends');
  const [search, setSearch] = useState('');

  const filteredFriends = contacts
    .filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  const groupChats = conversations.filter(
    (c) =>
      (c.type === 'group' || c.type === 'community') &&
      c.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="flex-1 h-full flex bg-[#eef0f5] dark:bg-slate-950 overflow-hidden">
      {/* Left Contacts Sub-Navigation */}
      <div className="w-full md:w-[320px] shrink-0 h-full bg-white dark:bg-slate-900 border-r border-[#e5e7eb] dark:border-slate-800 flex flex-col">
        <div className="px-4 pt-3.5 pb-3 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7589a3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm bạn bè, nhóm..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-[#eaedf0] dark:bg-slate-800 text-[13.5px] text-[#081c36] dark:text-slate-100 placeholder:text-[#7589a3] focus:outline-none focus:ring-1 focus:ring-[#0068ff]"
            />
          </div>
          <button
            type="button"
            onClick={onOpenAddFriend}
            title="Thêm bạn"
            className="w-9 h-9 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800"
          >
            <UserPlus className="w-[18px] h-[18px]" />
          </button>
        </div>

        <nav className="p-2 space-y-1">
          <button
            type="button"
            onClick={() => setSubTab('friends')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors ${
              subTab === 'friends'
                ? 'bg-[#e5efff] text-[#0068ff] dark:bg-slate-800 dark:text-[#38bdf8]'
                : 'text-[#081c36] dark:text-slate-200 hover:bg-[#f3f5f8] dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="flex items-center gap-3">
              <UserCheck className="w-[18px] h-[18px]" />
              <span>Danh sách bạn bè</span>
            </span>
            <span className="text-[12px] tabular-nums text-[#7589a3]">
              {contacts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('groups')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors ${
              subTab === 'groups'
                ? 'bg-[#e5efff] text-[#0068ff] dark:bg-slate-800 dark:text-[#38bdf8]'
                : 'text-[#081c36] dark:text-slate-200 hover:bg-[#f3f5f8] dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="flex items-center gap-3">
              <Users className="w-[18px] h-[18px]" />
              <span>Danh sách nhóm và cộng đồng</span>
            </span>
            <span className="text-[12px] tabular-nums text-[#7589a3]">
              {groupChats.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[14px] font-medium transition-colors ${
              subTab === 'requests'
                ? 'bg-[#e5efff] text-[#0068ff] dark:bg-slate-800 dark:text-[#38bdf8]'
                : 'text-[#081c36] dark:text-slate-200 hover:bg-[#f3f5f8] dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="flex items-center gap-3">
              <UserPlus className="w-[18px] h-[18px]" />
              <span>Lời mời kết bạn</span>
            </span>
            {friendRequests.length > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#dc2626] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {friendRequests.length}
              </span>
            )}
          </button>
        </nav>
      </div>

      {/* Main Right Detail Pane */}
      <div className="hidden md:flex flex-1 flex-col h-full overflow-hidden">
        <header className="h-[68px] shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e7eb] dark:border-slate-800 px-6 flex items-center justify-between">
          <h1 className="text-[16px] font-semibold text-[#081c36] dark:text-slate-100">
            {subTab === 'friends'
              ? `Danh sách bạn bè (${filteredFriends.length})`
              : subTab === 'groups'
              ? `Nhóm và cộng đồng (${groupChats.length})`
              : `Lời mời kết bạn (${friendRequests.length})`}
          </h1>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          {subTab === 'friends' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-800 divide-y divide-[#e5e7eb] dark:divide-slate-800">
              {filteredFriends.length === 0 ? (
                <div className="p-8 text-center text-[14px] text-[#7589a3]">
                  Không tìm thấy bạn bè phù hợp.
                </div>
              ) : (
                filteredFriends.map((person) => (
                  <div
                    key={person.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Avatar
                        avatarKey={person.avatarKey}
                        name={person.name}
                        size={44}
                        online={person.online}
                      />
                      <div className="min-w-0">
                        <div className="text-[14.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate">
                          {person.name}
                        </div>
                        <div className="text-[12.5px] text-[#7589a3] truncate">
                          {person.bio}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartDirectChat(person.id)}
                      className="px-3.5 py-1.5 rounded-md bg-[#e5efff] dark:bg-slate-800 text-[#0068ff] dark:text-[#38bdf8] hover:bg-[#d4e6ff] dark:hover:bg-slate-700 text-[13px] font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Nhắn tin</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {subTab === 'groups' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {groupChats.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => onSelectGroupChat(grp.id)}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-800 p-4 flex items-center gap-3.5 text-left hover:border-[#0068ff]/50 transition-colors"
                >
                  <Avatar
                    avatarKey={grp.avatarKey}
                    name={grp.name}
                    size={48}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate">
                      {grp.name}
                    </div>
                    <div className="text-[12.5px] text-[#7589a3] mt-0.5 tabular-nums">
                      {grp.type === 'community' ? 'Cộng đồng' : 'Nhóm'} ·{' '}
                      {grp.memberCount ?? grp.members.length} thành viên
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {subTab === 'requests' && (
            <div className="space-y-3">
              {friendRequests.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-800 p-10 text-center">
                  <p className="text-[14.5px] font-medium text-[#081c36] dark:text-slate-200">
                    Không có lời mời kết bạn nào
                  </p>
                  <p className="text-[13px] text-[#7589a3] mt-1">
                    Các lời mời kết bạn mới sẽ xuất hiện tại đây.
                  </p>
                </div>
              ) : (
                friendRequests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Avatar
                        avatarKey={req.avatarKey}
                        name={req.name}
                        size={48}
                      />
                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold text-[#081c36] dark:text-slate-100">
                          {req.name}
                        </div>
                        <div className="text-[12px] text-[#7589a3] tabular-nums">
                          {req.timeAgo} · {req.mutualGroups} nhóm chung
                        </div>
                        <p className="mt-1.5 text-[13px] text-[#475569] dark:text-slate-300 bg-[#f8fafc] dark:bg-slate-800/70 rounded-md px-3 py-2 border border-[#e5e7eb] dark:border-slate-700">
                          {req.message}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDeclineRequest(req.id)}
                        className="px-3.5 py-2 rounded-md border border-[#e5e7eb] dark:border-slate-700 text-[13px] font-medium text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 flex items-center gap-1.5"
                      >
                        <X className="w-4 h-4" />
                        <span>Từ chối</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAcceptRequest(req.id)}
                        className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] text-white text-[13px] font-medium flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Đồng ý</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
