'use client';

import { useRef, useState } from 'react';
import {
  FolderPlus,
  ImagePlus,
  Palette,
  Pin,
  RotateCcw,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import type {
  Conversation,
  ConversationType,
  ZaloSettings,
  ZaloUserProfile,
} from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

interface RoomSettingsTabProps {
  conversations: Conversation[];
  activeConversation: Conversation;
  profile: ZaloUserProfile;
  settings: ZaloSettings;
  onSelectConversation: (convId: string) => void;
  onCreateConversation: (name: string, type: ConversationType) => void;
  onUpdateConversationMeta: (patch: {
    name?: string;
    type?: ConversationType;
    memberCount?: number;
    subtitle?: string;
    customAvatarUrl?: string;
    chatBackground?: string;
    chatBackgroundImage?: string;
  }) => void;
  onUpdateProfile: (patch: Partial<ZaloUserProfile>) => void;
  onUpdateSettings: (patch: Partial<ZaloSettings>) => void;
  onAddPinnedItem: (senderName: string, preview: string) => void;
  onRemovePinnedItem: (pinId: string) => void;
  onClearAllMessages: () => void;
  onResetDemo: () => void;
}

const CHAT_BG_PRESETS: { label: string; value: string | undefined; swatch: string }[] = [
  { label: 'Mặc định', value: undefined, swatch: '#eef0f5' },
  { label: 'Xanh Zalo', value: '#e3eeff', swatch: '#e3eeff' },
  { label: 'Xanh ngọc', value: '#e6f7f2', swatch: '#e6f7f2' },
  { label: 'Tím dịu', value: '#f1edff', swatch: '#f1edff' },
  { label: 'Hồng phấn', value: '#fceef3', swatch: '#fceef3' },
  { label: 'Tối sâu', value: '#0f172a', swatch: '#0f172a' },
];

export function RoomSettingsTab({
  conversations,
  activeConversation,
  profile,
  settings,
  onSelectConversation,
  onCreateConversation,
  onUpdateConversationMeta,
  onUpdateProfile,
  onUpdateSettings,
  onAddPinnedItem,
  onRemovePinnedItem,
  onClearAllMessages,
  onResetDemo,
}: RoomSettingsTabProps) {
  const [showNewRoom, setShowNewRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomType, setNewRoomType] = useState<ConversationType>('group');

  const [pinSender, setPinSender] = useState('Đức - Qtv Chợ Dev');
  const [pinPreview, setPinPreview] = useState('');

  const roomAvatarInputRef = useRef<HTMLInputElement>(null);
  const myAvatarInputRef = useRef<HTMLInputElement>(null);
  const bgImageInputRef = useRef<HTMLInputElement>(null);

  const readDataUrl = (file: File, cb: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-5">
      {/* 1. Conversation Switcher & Create New Room */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100">
            Chọn hoặc tạo phòng chat
          </h3>
          <button
            type="button"
            onClick={() => setShowNewRoom((s) => !s)}
            className="text-[12px] font-semibold text-[#0068ff] dark:text-[#38bdf8] flex items-center gap-1 hover:underline"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>{showNewRoom ? 'Đóng' : 'Tạo phòng mới'}</span>
          </button>
        </div>

        <select
          value={activeConversation.id}
          onChange={(e) => onSelectConversation(e.target.value)}
          className="w-full h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13px] font-medium"
        >
          {conversations.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} (
              {c.type === 'community'
                ? 'Cộng đồng'
                : c.type === 'group'
                ? 'Nhóm'
                : '1-1'}
              )
            </option>
          ))}
        </select>

        {showNewRoom && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newRoomName.trim()) return;
              onCreateConversation(newRoomName.trim(), newRoomType);
              setNewRoomName('');
              setShowNewRoom(false);
            }}
            className="p-2.5 rounded-lg border border-[#c7ddff] dark:border-sky-800 bg-[#e5efff]/40 dark:bg-sky-950/40 space-y-2"
          >
            <input
              type="text"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              placeholder="Tên phòng / nhóm mới..."
              className="w-full h-8 px-2.5 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px]"
            />
            <div className="flex items-center gap-2">
              <select
                value={newRoomType}
                onChange={(e) =>
                  setNewRoomType(e.target.value as ConversationType)
                }
                className="flex-1 h-8 px-2 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px]"
              >
                <option value="community">Cộng đồng</option>
                <option value="group">Nhóm</option>
                <option value="direct">Cá nhân (1-1)</option>
              </select>
              <button
                type="submit"
                disabled={!newRoomName.trim()}
                className="px-3 h-8 rounded bg-[#0068ff] text-white text-[12px] font-semibold disabled:opacity-45"
              >
                Tạo
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 2. Active Room Metadata */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-3">
        <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100">
          Thông tin đoạn chat
        </h3>

        <div className="flex items-center gap-3">
          <Avatar
            avatarKey={activeConversation.avatarKey}
            customUrl={activeConversation.customAvatarUrl}
            name={activeConversation.name}
            size={48}
          />
          <input
            ref={roomAvatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                readDataUrl(file, (url) =>
                  onUpdateConversationMeta({ customAvatarUrl: url })
                );
              }
              e.target.value = '';
            }}
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => roomAvatarInputRef.current?.click()}
              className="px-3 py-1.5 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[12.5px] font-medium hover:bg-[#f8fafc] dark:hover:bg-slate-800"
            >
              Đổi ảnh phòng
            </button>
            {activeConversation.customAvatarUrl && (
              <button
                type="button"
                onClick={() =>
                  onUpdateConversationMeta({ customAvatarUrl: undefined })
                }
                className="text-[12px] text-[#dc2626] hover:underline"
              >
                Mặc định
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-[#7589a3] mb-1">
            Tên đoạn chat / Nhóm
          </label>
          <input
            type="text"
            value={activeConversation.name}
            onChange={(e) =>
              onUpdateConversationMeta({ name: e.target.value })
            }
            className="w-full h-9 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13.5px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[12px] font-medium text-[#7589a3] mb-1">
              Loại phòng
            </label>
            <select
              value={activeConversation.type}
              onChange={(e) =>
                onUpdateConversationMeta({
                  type: e.target.value as ConversationType,
                })
              }
              className="w-full h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13px]"
            >
              <option value="community">Cộng đồng</option>
              <option value="group">Nhóm</option>
              <option value="direct">Cá nhân (1-1)</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#7589a3] mb-1">
              Phụ đề / Trạng thái
            </label>
            <input
              type="text"
              value={activeConversation.subtitle || ''}
              onChange={(e) =>
                onUpdateConversationMeta({ subtitle: e.target.value })
              }
              placeholder="Đang hoạt động"
              className="w-full h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13px]"
            />
          </div>
        </div>
      </section>

      {/* 3. Customize "Tôi / Bạn" Profile */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-2.5">
        <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 flex items-center gap-1.5">
          <User className="w-4 h-4 text-[#0068ff]" />
          <span>Tài khoản &ldquo;Tôi / Bạn&rdquo;</span>
        </h3>
        <div className="flex items-center gap-2.5">
          <Avatar
            avatarKey={profile.avatarKey}
            customUrl={profile.customAvatarUrl}
            name={profile.name}
            size={38}
          />
          <input
            type="text"
            value={profile.name}
            onChange={(e) => onUpdateProfile({ name: e.target.value })}
            placeholder="Tên của bạn..."
            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13px]"
          />
          <input
            ref={myAvatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                readDataUrl(file, (url) =>
                  onUpdateProfile({ customAvatarUrl: url })
                );
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => myAvatarInputRef.current?.click()}
            title="Đổi avatar của bạn"
            className="h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-[12px] font-medium flex items-center gap-1 shrink-0"
          >
            <Upload className="w-3.5 h-3.5 text-[#0068ff]" />
            <span>Avatar</span>
          </button>
        </div>
      </section>

      {/* 4. Chat Wallpaper & Visual Display Toggles */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-3">
        <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 flex items-center gap-1.5">
          <Palette className="w-4 h-4 text-[#0068ff]" />
          <span>Nền & Tùy chọn hiển thị chat</span>
        </h3>

        <div>
          <div className="text-[12px] text-[#7589a3] mb-1.5">
            Màu nền / Ảnh nền khung chat Zalo
          </div>
          <div className="flex items-center flex-wrap gap-2">
            {CHAT_BG_PRESETS.map((bg) => {
              const active =
                !activeConversation.chatBackgroundImage &&
                activeConversation.chatBackground === bg.value;
              return (
                <button
                  key={bg.label}
                  type="button"
                  title={bg.label}
                  onClick={() =>
                    onUpdateConversationMeta({
                      chatBackground: bg.value,
                      chatBackgroundImage: undefined,
                    })
                  }
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    active
                      ? 'border-[#0068ff] scale-110'
                      : 'border-[#cbd5e1] dark:border-slate-600'
                  }`}
                  style={{ backgroundColor: bg.swatch }}
                />
              );
            })}

            <input
              ref={bgImageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  readDataUrl(file, (url) =>
                    onUpdateConversationMeta({ chatBackgroundImage: url })
                  );
                }
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => bgImageInputRef.current?.click()}
              className="h-7 px-2.5 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[11.5px] font-medium flex items-center gap-1 hover:bg-[#f8fafc] dark:hover:bg-slate-800"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#0068ff]" />
              <span>Ảnh nền</span>
            </button>

            {(activeConversation.chatBackground ||
              activeConversation.chatBackgroundImage) && (
              <button
                type="button"
                onClick={() =>
                  onUpdateConversationMeta({
                    chatBackground: undefined,
                    chatBackgroundImage: undefined,
                  })
                }
                className="text-[11.5px] text-[#dc2626] hover:underline"
              >
                Mặc định
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2 text-[12.5px] text-[#475569] dark:text-slate-300">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span>Hiển thị giờ trên tin nhắn</span>
            <input
              type="checkbox"
              checked={settings.showTimestamps !== false}
              onChange={(e) =>
                onUpdateSettings({ showTimestamps: e.target.checked })
              }
              className="w-4 h-4 accent-[#0068ff]"
            />
          </label>

          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span>Hiển thị tên người gửi</span>
            <input
              type="checkbox"
              checked={settings.showSenderNames !== false}
              onChange={(e) =>
                onUpdateSettings({ showSenderNames: e.target.checked })
              }
              className="w-4 h-4 accent-[#0068ff]"
            />
          </label>

          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span>Hiển thị trạng thái Đã gửi / Đã xem</span>
            <input
              type="checkbox"
              checked={settings.showReadReceipt !== false}
              onChange={(e) =>
                onUpdateSettings({ showReadReceipt: e.target.checked })
              }
              className="w-4 h-4 accent-[#0068ff]"
            />
          </label>
        </div>
      </section>

      {/* 5. Pinned Messages Manager */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-2.5">
        <h3 className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 flex items-center gap-1.5">
          <Pin className="w-4 h-4 text-[#0068ff]" />
          <span>
            Quản lý tin nhắn ghim ({activeConversation.pinnedMessages.length})
          </span>
        </h3>

        <div className="space-y-2">
          <input
            type="text"
            value={pinSender}
            onChange={(e) => setPinSender(e.target.value)}
            placeholder="Tên người ghim"
            className="w-full h-8 px-2.5 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[12.5px]"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={pinPreview}
              onChange={(e) => setPinPreview(e.target.value)}
              placeholder="Nội dung tin nhắn ghim..."
              className="flex-1 h-8 px-2.5 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[12.5px]"
            />
            <button
              type="button"
              onClick={() => {
                if (!pinPreview.trim()) return;
                onAddPinnedItem(
                  pinSender.trim() || 'Quản trị viên',
                  pinPreview.trim()
                );
                setPinPreview('');
              }}
              className="px-3 h-8 rounded-md bg-[#0068ff] text-white text-[12px] font-medium shrink-0"
            >
              Ghim
            </button>
          </div>
        </div>

        {activeConversation.pinnedMessages.length > 0 && (
          <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
            {activeConversation.pinnedMessages.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-[#f8fafc] dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 text-[12px]"
              >
                <div className="min-w-0">
                  <span className="font-semibold">{p.senderName}: </span>
                  <span className="text-[#475569] dark:text-slate-300">
                    {p.preview}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePinnedItem(p.id)}
                  aria-label="Bỏ ghim"
                  className="text-[#7589a3] hover:text-[#dc2626] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Danger / Reset Actions */}
      <section className="pt-4 border-t border-[#e5e7eb] dark:border-slate-800 space-y-2">
        <button
          type="button"
          onClick={onClearAllMessages}
          className="w-full py-2 px-3 rounded-lg border border-red-200 dark:border-red-900/60 text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30 text-[13px] font-medium flex items-center justify-center gap-1.5"
        >
          <Trash2 className="w-4 h-4" />
          <span>Xóa toàn bộ tin nhắn trong đoạn chat</span>
        </button>

        <button
          type="button"
          onClick={onResetDemo}
          className="w-full py-2 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-[13px] font-medium flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Khôi phục dữ liệu mẫu ban đầu</span>
        </button>
      </section>
    </div>
  );
}
