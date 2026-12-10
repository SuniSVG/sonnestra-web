'use client';

import Image from 'next/image';
import { useState } from 'react';
import {
  Check,
  Mic,
  MicOff,
  PhoneOff,
  Plus,
  RotateCcw,
  Search,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import type {
  ContactPerson,
  Conversation,
  ZaloMessage,
  ZaloSettings,
  ZaloUserProfile,
} from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

/* 1. Lightbox Modal */
export function LightboxModal({
  imageUrl,
  caption,
  onClose,
}: {
  imageUrl: string;
  caption?: string;
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng ảnh"
        className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
      >
        <X className="w-5 h-5" />
      </button>
      <Image
        src={imageUrl}
        alt={caption || 'Xem ảnh'}
        width={1200}
        height={900}
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
        className="max-w-full max-h-[82vh] w-auto h-auto rounded-lg object-contain shadow-2xl"
      />
      {caption && (
        <p className="mt-3 text-[13.5px] text-white/90">{caption}</p>
      )}
    </div>
  );
}

/* 2. Add Friend Modal */
export function AddFriendModal({
  onClose,
  onAddFriend,
}: {
  onClose: () => void;
  onAddFriend: (name: string, phone: string) => void;
}) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() && !name.trim()) return;
    onAddFriend(name.trim() || `Bạn mới (${phone.trim()})`, phone.trim() || '0909 123 456');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold text-[#081c36] dark:text-slate-100">
            Thêm bạn
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#7589a3] hover:text-[#081c36]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#475569] dark:text-slate-300 mb-1.5">
              Số điện thoại
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ví dụ: 0909 123 456"
              className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#475569] dark:text-slate-300 mb-1.5">
              Tên hiển thị
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nhập tên người bạn muốn kết bạn"
              className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[13px] font-medium text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] text-white text-[13px] font-medium"
            >
              Kết bạn & Nhắn tin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* 3. Create Group Modal */
export function CreateGroupModal({
  contacts,
  onClose,
  onCreateGroup,
}: {
  contacts: ContactPerson[];
  onClose: () => void;
  onCreateGroup: (name: string, memberIds: string[]) => void;
}) {
  const [groupName, setGroupName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const filtered = contacts.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    onCreateGroup(groupName.trim(), selectedIds);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold text-[#081c36] dark:text-slate-100">
            Tạo nhóm
          </h2>
          <button type="button" onClick={onClose} className="text-[#7589a3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <input
            type="text"
            required
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Nhập tên nhóm..."
            className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
          />

          <div className="relative">
            <Search className="w-4 h-4 text-[#7589a3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên bạn bè để thêm vào nhóm"
              className="w-full h-9 pl-9 pr-3 rounded-full bg-[#f1f3f6] dark:bg-slate-800 text-[13px] focus:outline-none"
            />
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-[#f0f2f5] dark:divide-slate-800 border border-[#e5e7eb] dark:border-slate-800 rounded-lg">
            {filtered.map((c) => {
              const checked = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleId(c.id)}
                  className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar avatarKey={c.avatarKey} name={c.name} size={34} />
                    <span className="text-[13.5px] font-medium text-[#081c36] dark:text-slate-100">
                      {c.name}
                    </span>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                      checked
                        ? 'bg-[#0068ff] border-[#0068ff] text-white'
                        : 'border-[#cbd5e1] dark:border-slate-600'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[13px] font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={!groupName.trim()}
              className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] disabled:opacity-40 text-white text-[13px] font-medium"
            >
              Tạo nhóm ({selectedIds.length + 1})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* 4. Add Member Modal */
export function AddMemberModal({
  conversation,
  contacts,
  onClose,
  onAddMembers,
}: {
  conversation: Conversation;
  contacts: ContactPerson[];
  onClose: () => void;
  onAddMembers: (memberIds: string[]) => void;
}) {
  const existingIds = new Set(conversation.members.map((m) => m.id));
  const available = contacts.filter((c) => !existingIds.has(c.id));
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold">
            Thêm thành viên vào {conversation.name}
          </h2>
          <button type="button" onClick={onClose} className="text-[#7589a3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {available.length === 0 ? (
            <p className="text-[13.5px] text-[#7589a3] py-4 text-center">
              Tất cả bạn bè trong danh bạ đã tham gia nhóm này.
            </p>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-[#f0f2f5] dark:divide-slate-800 border border-[#e5e7eb] dark:border-slate-800 rounded-lg">
              {available.map((c) => {
                const checked = selected.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggle(c.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar avatarKey={c.avatarKey} name={c.name} size={34} />
                      <span className="text-[13.5px] font-medium">{c.name}</span>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        checked
                          ? 'bg-[#0068ff] border-[#0068ff] text-white'
                          : 'border-[#cbd5e1] dark:border-slate-600'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[13px] font-medium"
            >
              Đóng
            </button>
            {available.length > 0 && (
              <button
                type="button"
                disabled={selected.length === 0}
                onClick={() => {
                  onAddMembers(selected);
                  onClose();
                }}
                className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] disabled:opacity-40 text-white text-[13px] font-medium"
              >
                Thêm ({selected.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 5. Create Poll Modal */
export function CreatePollModal({
  onClose,
  onCreatePoll,
}: {
  onClose: () => void;
  onCreatePoll: (question: string, options: string[]) => void;
}) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validOpts = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim() || validOpts.length < 2) return;
    onCreatePoll(question.trim(), validOpts);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold">Tạo bình chọn</h2>
          <button type="button" onClick={onClose} className="text-[#7589a3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[13px] font-medium mb-1">
              Chủ đề bình chọn
            </label>
            <input
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Đặt câu hỏi bình chọn..."
              className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[13px] font-medium">Các lựa chọn</label>
            {options.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                required={idx < 2}
                value={opt}
                onChange={(e) =>
                  setOptions((prev) =>
                    prev.map((v, i) => (i === idx ? e.target.value : v))
                  )
                }
                placeholder={`Lựa chọn ${idx + 1}`}
                className="w-full h-9 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
              />
            ))}
            {options.length < 5 && (
              <button
                type="button"
                onClick={() => setOptions((p) => [...p, ''])}
                className="text-[13px] font-medium text-[#0068ff] flex items-center gap-1 pt-1"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm lựa chọn</span>
              </button>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[13px] font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] text-white text-[13px] font-medium"
            >
              Tạo bình chọn
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* 6. Create To-Do Modal */
export function CreateTodoModal({
  contacts,
  activeConversation,
  onClose,
  onCreateTodo,
}: {
  contacts: ContactPerson[];
  activeConversation?: Conversation;
  onClose: () => void;
  onCreateTodo: (title: string, assigneeName: string, dueDate: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('James Mai');
  const [dueDate, setDueDate] = useState('Hôm nay, 18:00');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreateTodo(title.trim(), assignee, dueDate);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold">
            Giao việc mới {activeConversation ? `· ${activeConversation.name}` : ''}
          </h2>
          <button type="button" onClick={onClose} className="text-[#7589a3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-[13px] font-medium mb-1">
              Nội dung công việc
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Gửi báo cáo sprint tuần này"
              className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-medium mb-1">
                Người thực hiện
              </label>
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13.5px]"
              >
                <option value="James Mai">James Mai (Tôi)</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-1">
                Thời hạn
              </label>
              <input
                type="text"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13.5px]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[13px] font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] text-white text-[13px] font-medium"
            >
              Giao việc
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* 7. Forward Message Modal */
export function ForwardModal({
  message,
  conversations,
  onClose,
  onForwardTo,
}: {
  message: ZaloMessage;
  conversations: Conversation[];
  onClose: () => void;
  onForwardTo: (targetConvId: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold">Chuyển tiếp tin nhắn</h2>
          <button type="button" onClick={onClose} className="text-[#7589a3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="p-3 rounded-lg bg-[#f8fafc] dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 text-[13px] text-[#475569] dark:text-slate-300 truncate">
            &ldquo;{message.text || `[${message.kind}]`}&rdquo;
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[#f0f2f5] dark:divide-slate-800">
            {conversations.map((c) => (
              <div
                key={c.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar avatarKey={c.avatarKey} name={c.name} size={36} />
                  <span className="text-[13.5px] font-medium truncate">
                    {c.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onForwardTo(c.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-md bg-[#e5efff] dark:bg-slate-800 text-[#0068ff] dark:text-[#38bdf8] hover:bg-[#d4e6ff] text-[12.5px] font-medium shrink-0"
                >
                  Gửi
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 8. Profile & Settings Modal */
export function SettingsProfileModal({
  mode,
  profile,
  settings,
  onUpdateProfile,
  onUpdateSettings,
  onResetDemo,
  onClose,
}: {
  mode: 'profile' | 'settings';
  profile: ZaloUserProfile;
  settings: ZaloSettings;
  onUpdateProfile: (next: ZaloUserProfile) => void;
  onUpdateSettings: (next: ZaloSettings) => void;
  onResetDemo: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl border border-[#e5e7eb] dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-[15.5px] font-semibold">
            {mode === 'profile' ? 'Thông tin tài khoản' : 'Cài đặt Zalo'}
          </h2>
          <button type="button" onClick={onClose} className="text-[#7589a3]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'profile' ? (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <Avatar
                avatarKey={profile.avatarKey}
                name={profile.name}
                size={56}
              />
              <div>
                <div className="text-[15px] font-semibold">{profile.name}</div>
                <div className="text-[12.5px] text-[#7589a3] tabular-nums">
                  {profile.phone}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium mb-1">
                Tên hiển thị
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium mb-1">
                Giới thiệu ngắn
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[14px]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md border border-[#d8dee6] dark:border-slate-700 text-[13px] font-medium"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateProfile({
                    ...profile,
                    name: name.trim() || profile.name,
                    bio: bio.trim(),
                  });
                  onClose();
                }}
                className="px-4 py-2 rounded-md bg-[#0068ff] hover:bg-[#0055d4] text-white text-[13px] font-medium"
              >
                Cập nhật
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-[14px] font-medium">Giao diện tối (Dark Mode)</div>
                <div className="text-[12px] text-[#7589a3]">
                  Chuyển đổi nền sáng / tối cho toàn bộ không gian chat
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.darkMode}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, darkMode: e.target.checked })
                }
                className="w-4 h-4 accent-[#0068ff]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-[14px] font-medium">Tự động phản hồi mẫu</div>
                <div className="text-[12px] text-[#7589a3]">
                  Thành viên sẽ trả lời tự nhiên sau khi bạn gửi tin nhắn
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoReplyDemo}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    autoReplyDemo: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-[#0068ff]"
              />
            </label>

            <div className="pt-3 border-t border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#dc2626] hover:underline"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Khôi phục dữ liệu mặc định</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md bg-[#0068ff] text-white text-[13px] font-medium"
              >
                Xong
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* 9. Voice / Video Call Modal */
export function CallModal({
  conversation,
  mode,
  onClose,
}: {
  conversation: Conversation;
  mode: 'audio' | 'video';
  onClose: () => void;
}) {
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(mode === 'audio');

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-[#0f172a] text-white border border-slate-700 p-7 flex flex-col items-center text-center shadow-2xl">
        <Avatar
          avatarKey={conversation.avatarKey}
          name={conversation.name}
          size={84}
        />
        <h3 className="mt-4 text-[18px] font-semibold">{conversation.name}</h3>
        <p className="mt-1 text-[13px] text-slate-300">
          {mode === 'video' ? 'Đang gọi video Zalo...' : 'Đang đổ chuông...'}
        </p>

        <div className="mt-8 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setMicMuted((m) => !m)}
            aria-label={micMuted ? 'Bật mic' : 'Tắt mic'}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              micMuted ? 'bg-white text-slate-900' : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setCamOff((c) => !c)}
            aria-label={camOff ? 'Bật camera' : 'Tắt camera'}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
              camOff ? 'bg-slate-800 text-slate-400' : 'bg-white text-slate-900'
            }`}
          >
            {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kết thúc cuộc gọi"
            className="w-12 h-12 rounded-full bg-[#dc2626] hover:bg-red-700 flex items-center justify-center text-white"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
