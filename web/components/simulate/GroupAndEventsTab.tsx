'use client';

import { useRef, useState } from 'react';
import {
  Calendar,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Minus,
  Plus,
  Sparkles,
  Upload,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  AvatarKey,
  Conversation,
  ConversationType,
  GroupMember,
} from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

export type GroupSystemEventKind =
  | 'added'
  | 'joined_link'
  | 'left'
  | 'kicked'
  | 'renamed'
  | 'custom';

export interface GroupSystemEventPayload {
  kind: GroupSystemEventKind;
  text: string;
  timestamp: string;
  countDelta: number;
  addMember?: {
    name: string;
    avatarKey: AvatarKey;
    customAvatarUrl?: string;
    role: GroupMember['role'];
  };
  removeMemberName?: string;
}

interface GroupAndEventsTabProps {
  conversation: Conversation;
  onUpdateConversationMeta: (patch: {
    name?: string;
    type?: ConversationType;
    memberCount?: number;
  }) => void;
  onAddSystemEvent: (payload: GroupSystemEventPayload) => void;
  onAddCustomMember: (member: {
    name: string;
    avatarKey: AvatarKey;
    customAvatarUrl?: string;
    role: GroupMember['role'];
    announceJoin: boolean;
    incrementCount: boolean;
  }) => void;
  onRemoveMember: (
    memberId: string,
    options: { announceMode: 'none' | 'left' | 'kicked'; decrementCount: boolean }
  ) => void;
  onUpdateMemberRole: (memberId: string, role: GroupMember['role']) => void;
  onUseMemberAsSender: (member: GroupMember) => void;
}

const PRESET_AVATARS: { key: AvatarKey; label: string }[] = [
  { key: 'duck_meme', label: 'Vịt' },
  { key: 'cat_meme', label: 'Mèo' },
  { key: 'minh_tuan', label: 'Nam' },
  { key: 'ngoc_linh', label: 'Nữ' },
  { key: 'duc_qtv', label: 'Chữ' },
  { key: 'khanh_vy', label: 'Vy' },
];

function currentTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

export function GroupAndEventsTab({
  conversation,
  onUpdateConversationMeta,
  onAddSystemEvent,
  onAddCustomMember,
  onRemoveMember,
  onUpdateMemberRole,
  onUseMemberAsSender,
}: GroupAndEventsTabProps) {
  const currentCount = conversation.memberCount ?? conversation.members.length;

  // System event builder state
  const [eventKind, setEventKind] = useState<GroupSystemEventKind>('added');
  const [actorName, setActorName] = useState('Đức - Qtv Chợ Dev');
  const [targetName, setTargetName] = useState('Hoàng Nam');
  const [eventTime, setEventTime] = useState(currentTimeHHMM());
  const [autoAdjustCount, setAutoAdjustCount] = useState(true);
  const [syncMemberList, setSyncMemberList] = useState(true);

  // Add member form state
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] =
    useState<GroupMember['role']>('Thành viên');
  const [newMemberAvatar, setNewMemberAvatar] = useState<AvatarKey>('khanh_vy');
  const [newMemberCustomAvatar, setNewMemberCustomAvatar] = useState<
    string | undefined
  >(undefined);
  const [announceNewMember, setAnnounceNewMember] = useState(true);
  const [incrementOnAdd, setIncrementOnAdd] = useState(true);
  const [leaveAnnounceMode, setLeaveAnnounceMode] = useState<
    'left' | 'kicked' | 'none'
  >('left');

  const memberAvatarInputRef = useRef<HTMLInputElement>(null);

  const setCount = (next: number) => {
    const clamped = Math.max(1, Math.min(9999999, Math.floor(next || 1)));
    onUpdateConversationMeta({ memberCount: clamped });
  };

  const buildEventPreview = (): string => {
    const actor = actorName.trim() || 'Bạn';
    const target = targetName.trim() || 'Thành viên mới';
    switch (eventKind) {
      case 'added':
        return `${actor} đã thêm ${target} vào nhóm`;
      case 'joined_link':
        return `${target} đã tham gia nhóm qua đường dẫn mời`;
      case 'left':
        return `${target} đã rời khỏi nhóm`;
      case 'kicked':
        return `${actor} đã mời ${target} ra khỏi nhóm`;
      case 'renamed':
        return `${actor} đã đổi tên nhóm thành "${target}"`;
      case 'custom':
      default:
        return target;
    }
  };

  const previewText = buildEventPreview();
  const isJoinEvent = eventKind === 'added' || eventKind === 'joined_link';
  const isLeaveEvent = eventKind === 'left' || eventKind === 'kicked';

  const handleSubmitEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewText.trim()) return;

    const countDelta = autoAdjustCount
      ? isJoinEvent
        ? 1
        : isLeaveEvent
        ? -1
        : 0
      : 0;

    onAddSystemEvent({
      kind: eventKind,
      text: previewText.trim(),
      timestamp: eventTime.trim() || currentTimeHHMM(),
      countDelta,
      addMember:
        syncMemberList && isJoinEvent
          ? {
              name: targetName.trim() || 'Thành viên mới',
              avatarKey: 'hoang_nam',
              role: 'Thành viên',
            }
          : undefined,
      removeMemberName:
        syncMemberList && isLeaveEvent ? targetName.trim() : undefined,
    });

    if (eventKind !== 'custom') {
      setEventTime(currentTimeHHMM());
    }
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMemberName.trim();
    if (!cleaned) return;
    onAddCustomMember({
      name: cleaned,
      avatarKey: newMemberAvatar,
      customAvatarUrl: newMemberCustomAvatar,
      role: newMemberRole,
      announceJoin: announceNewMember,
      incrementCount: incrementOnAdd,
    });
    setNewMemberName('');
    setNewMemberCustomAvatar(undefined);
  };

  const EVENT_OPTIONS: {
    id: GroupSystemEventKind;
    label: string;
    icon: typeof UserPlus;
  }[] = [
    { id: 'added', label: 'Được thêm vào', icon: UserPlus },
    { id: 'joined_link', label: 'Tự vào qua link', icon: LogIn },
    { id: 'left', label: 'Rời khỏi nhóm', icon: LogOut },
    { id: 'kicked', label: 'Mời ra nhóm', icon: UserMinus },
    { id: 'renamed', label: 'Đổi tên nhóm', icon: Sparkles },
    { id: 'custom', label: 'Ngày / Tùy chỉnh', icon: Calendar },
  ];

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-5">
      {/* 1. Member Count Customizer */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#0068ff]" />
            <span>Tùy chỉnh số thành viên</span>
          </h3>
          <span className="text-[12px] font-semibold text-[#0068ff] dark:text-[#38bdf8] tabular-nums">
            {currentCount} người
          </span>
        </div>

        {conversation.type === 'direct' && (
          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-2 text-[12px]">
            <span className="text-amber-800 dark:text-amber-200">
              Đang ở chế độ chat 1-1 nên không hiện số thành viên.
            </span>
            <button
              type="button"
              onClick={() => onUpdateConversationMeta({ type: 'group' })}
              className="px-2 py-1 rounded bg-[#0068ff] text-white font-medium shrink-0"
            >
              Chuyển Nhóm
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCount(currentCount - 10)}
            className="h-9 px-2 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f1f3f6] dark:hover:bg-slate-700 text-[12px] font-semibold tabular-nums"
          >
            -10
          </button>
          <button
            type="button"
            onClick={() => setCount(currentCount - 1)}
            aria-label="Giảm 1 thành viên"
            className="w-9 h-9 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f1f3f6] dark:hover:bg-slate-700 flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            type="number"
            min={1}
            max={9999999}
            aria-label="Số lượng thành viên"
            value={currentCount}
            onChange={(e) => setCount(Number(e.target.value))}
            className="flex-1 min-w-0 h-9 px-2 text-center text-[14px] font-bold tabular-nums rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
          />
          <button
            type="button"
            onClick={() => setCount(currentCount + 1)}
            aria-label="Tăng 1 thành viên"
            className="w-9 h-9 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f1f3f6] dark:hover:bg-slate-700 flex items-center justify-center"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCount(currentCount + 10)}
            className="h-9 px-2 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f1f3f6] dark:hover:bg-slate-700 text-[12px] font-semibold tabular-nums"
          >
            +10
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[5, 18, 50, 120, 360, 1000, 5200].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setCount(preset)}
              className={`px-2 py-1 rounded text-[11.5px] font-medium border tabular-nums transition-colors ${
                currentCount === preset
                  ? 'border-[#0068ff] bg-[#e5efff] text-[#0068ff] dark:bg-sky-950 dark:text-[#38bdf8]'
                  : 'border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 text-[#475569] dark:text-slate-300 hover:bg-[#eef0f5]'
              }`}
            >
              {preset.toLocaleString('vi-VN')}
            </button>
          ))}
        </div>
      </section>

      {/* 2. System Join / Leave Group Event Generator */}
      <form
        onSubmit={handleSubmitEvent}
        className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-3"
      >
        <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100">
          Tạo thông báo Vào nhóm / Ra nhóm
        </h3>

        <div className="grid grid-cols-2 gap-1.5">
          {EVENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = eventKind === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEventKind(opt.id)}
                className={`px-2.5 py-2 rounded-lg border text-[12px] font-medium flex items-center gap-1.5 text-left transition-colors ${
                  active
                    ? 'border-[#0068ff] bg-[#e5efff]/70 dark:bg-sky-950/60 text-[#0068ff] dark:text-[#38bdf8]'
                    : 'border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/50 text-[#475569] dark:text-slate-300 hover:bg-[#eef0f5] dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {(eventKind === 'added' ||
          eventKind === 'kicked' ||
          eventKind === 'renamed') && (
          <div>
            <label className="block text-[11.5px] font-medium text-[#7589a3] mb-1">
              {eventKind === 'added'
                ? 'Người thêm'
                : eventKind === 'kicked'
                ? 'Người mời ra (QTV)'
                : 'Người thực hiện'}
            </label>
            <input
              type="text"
              value={actorName}
              onChange={(e) => setActorName(e.target.value)}
              placeholder="Ví dụ: Bạn hoặc Đức - Qtv"
              className="w-full h-8 px-2.5 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[12.5px]"
            />
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="block text-[11.5px] font-medium text-[#7589a3] mb-1">
              {eventKind === 'renamed'
                ? 'Tên nhóm mới'
                : eventKind === 'custom'
                ? 'Nội dung thông báo'
                : 'Tên thành viên'}
            </label>
            <input
              type="text"
              value={targetName}
              onChange={(e) => setTargetName(e.target.value)}
              placeholder={
                eventKind === 'custom'
                  ? 'Ví dụ: Hôm nay hoặc 09/12/2026'
                  : 'Nhập tên thành viên...'
              }
              className="w-full h-8 px-2.5 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[12.5px]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#7589a3] mb-1">
              Giờ
            </label>
            <input
              type="text"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              placeholder="11:30"
              className="w-full h-8 px-2 text-center rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[12.5px] tabular-nums"
            />
          </div>
        </div>

        {/* Quick-fill from existing members */}
        {eventKind !== 'renamed' && eventKind !== 'custom' && (
          <div className="flex flex-wrap gap-1">
            {conversation.members.slice(0, 6).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTargetName(m.name.replace(' (Bạn)', ''))}
                className="px-2 py-0.5 rounded bg-[#f1f3f6] dark:bg-slate-800 text-[11px] text-[#475569] dark:text-slate-300 hover:text-[#0068ff]"
              >
                {m.name.replace(' (Bạn)', '')}
              </button>
            ))}
          </div>
        )}

        {(isJoinEvent || isLeaveEvent) && (
          <div className="space-y-1.5 text-[12px] text-[#475569] dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoAdjustCount}
                onChange={(e) => setAutoAdjustCount(e.target.checked)}
                className="accent-[#0068ff]"
              />
              <span>
                Tự động {isJoinEvent ? '+1' : '-1'} số thành viên hiển thị
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={syncMemberList}
                onChange={(e) => setSyncMemberList(e.target.checked)}
                className="accent-[#0068ff]"
              />
              <span>
                {isJoinEvent
                  ? 'Thêm vào danh sách thành viên'
                  : 'Xóa khỏi danh sách thành viên'}
              </span>
            </label>
          </div>
        )}

        <div className="p-2.5 rounded-lg bg-[#f1f3f6] dark:bg-slate-800/80 text-center text-[12px] text-[#475569] dark:text-slate-300">
          {previewText}
        </div>

        <button
          type="submit"
          className="w-full py-2 px-3 rounded-lg bg-[#0068ff] hover:bg-[#0055d4] text-white text-[13px] font-semibold transition-colors"
        >
          Chèn thông báo vào đoạn chat
        </button>
      </form>

      {/* 3. Member List & Direct Join/Leave Controls */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100">
            Danh sách thành viên ({conversation.members.length})
          </h3>
          <select
            value={leaveAnnounceMode}
            onChange={(e) =>
              setLeaveAnnounceMode(e.target.value as 'left' | 'kicked' | 'none')
            }
            title="Kiểu thông báo khi cho ra nhóm"
            className="h-7 px-2 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
          >
            <option value="left">Ra nhóm: Tự rời</option>
            <option value="kicked">Ra nhóm: Bị mời ra</option>
            <option value="none">Ra nhóm: Không báo</option>
          </select>
        </div>

        {/* Add New Member Form */}
        <form
          onSubmit={handleAddMemberSubmit}
          className="p-2.5 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/50 space-y-2.5"
        >
          <div className="text-[12px] font-semibold text-[#081c36] dark:text-slate-200">
            Thêm thành viên mới vào nhóm
          </div>
          <div className="flex items-center gap-2">
            <Avatar
              avatarKey={newMemberAvatar}
              customUrl={newMemberCustomAvatar}
              name={newMemberName || 'TV'}
              size={34}
            />
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Tên thành viên mới..."
              className="flex-1 min-w-0 h-8 px-2.5 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={newMemberRole}
              onChange={(e) =>
                setNewMemberRole(e.target.value as GroupMember['role'])
              }
              className="h-8 px-2 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
            >
              <option value="Thành viên">Thành viên</option>
              <option value="Phó nhóm">Phó nhóm</option>
              <option value="Trưởng nhóm">Trưởng nhóm</option>
            </select>

            <input
              ref={memberAvatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    setNewMemberCustomAvatar(reader.result);
                  }
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => memberAvatarInputRef.current?.click()}
              className="h-8 px-2.5 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[11.5px] font-medium flex items-center gap-1"
            >
              <Upload className="w-3 h-3 text-[#0068ff]" />
              <span>Ảnh</span>
            </button>

            <div className="flex items-center gap-1 overflow-x-auto">
              {PRESET_AVATARS.map((av) => (
                <button
                  key={av.key}
                  type="button"
                  title={av.label}
                  onClick={() => {
                    setNewMemberAvatar(av.key);
                    setNewMemberCustomAvatar(undefined);
                  }}
                  className={`rounded-full p-0.5 border shrink-0 ${
                    !newMemberCustomAvatar && newMemberAvatar === av.key
                      ? 'border-[#0068ff]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <Avatar avatarKey={av.key} name={av.label} size={20} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#475569] dark:text-slate-300">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={announceNewMember}
                onChange={(e) => setAnnounceNewMember(e.target.checked)}
                className="accent-[#0068ff]"
              />
              <span>Báo vào nhóm</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={incrementOnAdd}
                onChange={(e) => setIncrementOnAdd(e.target.checked)}
                className="accent-[#0068ff]"
              />
              <span>+1 số người</span>
            </label>
            <button
              type="submit"
              disabled={!newMemberName.trim()}
              className="px-3 py-1 rounded-md bg-[#0068ff] hover:bg-[#0055d4] disabled:opacity-45 text-white text-[12px] font-semibold"
            >
              Thêm
            </button>
          </div>
        </form>

        {/* Current Members */}
        <div className="space-y-1.5 max-h-60 overflow-y-auto">
          {conversation.members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-white dark:bg-slate-800/60"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Avatar
                  avatarKey={member.avatarKey}
                  customUrl={member.customAvatarUrl}
                  name={member.name}
                  size={30}
                  online={member.online}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate">
                    {member.name}
                  </div>
                  <select
                    value={member.role}
                    onChange={(e) =>
                      onUpdateMemberRole(
                        member.id,
                        e.target.value as GroupMember['role']
                      )
                    }
                    className="mt-0.5 text-[11px] text-[#7589a3] bg-transparent border-none p-0 focus:outline-none cursor-pointer"
                  >
                    <option value="Trưởng nhóm">Trưởng nhóm</option>
                    <option value="Phó nhóm">Phó nhóm</option>
                    <option value="Thành viên">Thành viên</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onUseMemberAsSender(member)}
                  title="Chọn làm người gửi tin nhắn"
                  className="p-1.5 rounded hover:bg-[#e5efff] dark:hover:bg-slate-700 text-[#0068ff] dark:text-[#38bdf8]"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                </button>
                {member.id !== 'me' && (
                  <button
                    type="button"
                    onClick={() =>
                      onRemoveMember(member.id, {
                        announceMode: leaveAnnounceMode,
                        decrementCount: true,
                      })
                    }
                    title="Cho ra khỏi nhóm"
                    className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-[#dc2626]"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
