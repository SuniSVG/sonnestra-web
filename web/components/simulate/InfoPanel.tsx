'use client';

import Image from 'next/image';
import { useState } from 'react';
import {
  Bell,
  BellOff,
  ChevronDown,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  LogOut,
  Pin,
  PinOff,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Conversation } from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';

interface InfoPanelProps {
  conversation: Conversation;
  onClose: () => void;
  onTogglePin: () => void;
  onToggleMute: () => void;
  onOpenAddMember: () => void;
  onOpenLightbox: (url: string, caption?: string) => void;
  onClearHistory: () => void;
  onDeleteConversation: () => void;
  onStartDirectChat: (userId: string) => void;
  onShowToast: (msg: string) => void;
}

export function InfoPanel({
  conversation,
  onClose,
  onTogglePin,
  onToggleMute,
  onOpenAddMember,
  onOpenLightbox,
  onClearHistory,
  onDeleteConversation,
  onStartDirectChat,
  onShowToast,
}: InfoPanelProps) {
  const [openSections, setOpenSections] = useState({
    members: true,
    board: true,
    media: true,
    files: true,
    links: false,
    security: false,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sharedImages = conversation.messages.filter(
    (m) => m.kind === 'image' && m.imageUrl && !m.recalled
  );
  const sharedFiles = conversation.messages.filter(
    (m) => m.kind === 'file' && m.file && !m.recalled
  );

  return (
    <aside
      aria-label="Thông tin hội thoại"
      className="w-full sm:w-[320px] shrink-0 h-full bg-white dark:bg-slate-900 border-l border-[#e5e7eb] dark:border-slate-800 flex flex-col overflow-hidden"
    >
      {/* Panel Header */}
      <div className="h-[68px] shrink-0 px-4 border-b border-[#e5e7eb] dark:border-slate-800 flex items-center justify-between">
        <h2 className="text-[16px] font-semibold text-[#081c36] dark:text-slate-100">
          {conversation.type === 'direct' || conversation.type === 'cloud'
            ? 'Thông tin hội thoại'
            : 'Thông tin nhóm'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng bảng thông tin"
          className="lg:hidden w-8 h-8 rounded-md flex items-center justify-center text-[#7589a3] hover:bg-[#f1f3f6] dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto divide-y-[6px] divide-[#eef0f5] dark:divide-slate-950">
        {/* Top Profile & Quick Action Buttons */}
        <div className="px-4 py-5 flex flex-col items-center text-center">
          <Avatar
            avatarKey={conversation.avatarKey}
            customUrl={conversation.customAvatarUrl}
            name={conversation.name}
            size={60}
          />
          <h3 className="mt-2.5 text-[16px] font-semibold text-[#081c36] dark:text-slate-100">
            {conversation.name}
          </h3>
          <p className="text-[12.5px] text-[#7589a3] mt-0.5">
            {conversation.type === 'community'
              ? `Cộng đồng · ${conversation.memberCount ?? conversation.members.length} thành viên`
              : conversation.type === 'group'
              ? `Nhóm · ${conversation.memberCount ?? conversation.members.length} thành viên`
              : conversation.subtitle || 'Hội thoại cá nhân'}
          </p>

          <div className="mt-4 flex items-start justify-center gap-5 w-full">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex flex-col items-center gap-1.5 group w-16"
            >
              <span className="w-9 h-9 rounded-full bg-[#eaedf0] dark:bg-slate-800 group-hover:bg-[#dfe4ea] dark:group-hover:bg-slate-700 flex items-center justify-center text-[#081c36] dark:text-slate-200 transition-colors">
                {conversation.muted ? (
                  <Bell className="w-4 h-4" />
                ) : (
                  <BellOff className="w-4 h-4" />
                )}
              </span>
              <span className="text-[11.5px] text-[#475569] dark:text-slate-300 leading-tight">
                {conversation.muted ? 'Bật thông báo' : 'Tắt thông báo'}
              </span>
            </button>

            <button
              type="button"
              onClick={onTogglePin}
              className="flex flex-col items-center gap-1.5 group w-16"
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  conversation.pinned
                    ? 'bg-[#e5efff] text-[#0068ff] dark:bg-sky-950 dark:text-[#38bdf8]'
                    : 'bg-[#eaedf0] dark:bg-slate-800 text-[#081c36] dark:text-slate-200 group-hover:bg-[#dfe4ea]'
                }`}
              >
                {conversation.pinned ? (
                  <PinOff className="w-4 h-4" />
                ) : (
                  <Pin className="w-4 h-4" />
                )}
              </span>
              <span className="text-[11.5px] text-[#475569] dark:text-slate-300 leading-tight">
                {conversation.pinned ? 'Bỏ ghim' : 'Ghim hội thoại'}
              </span>
            </button>

            {(conversation.type === 'community' || conversation.type === 'group') && (
              <button
                type="button"
                onClick={onOpenAddMember}
                className="flex flex-col items-center gap-1.5 group w-16"
              >
                <span className="w-9 h-9 rounded-full bg-[#eaedf0] dark:bg-slate-800 group-hover:bg-[#dfe4ea] dark:group-hover:bg-slate-700 flex items-center justify-center text-[#081c36] dark:text-slate-200 transition-colors">
                  <UserPlus className="w-4 h-4" />
                </span>
                <span className="text-[11.5px] text-[#475569] dark:text-slate-300 leading-tight">
                  Thêm thành viên
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Members Section (Group / Community) */}
        {(conversation.type === 'community' || conversation.type === 'group') && (
          <div className="px-4 py-3">
            <button
              type="button"
              onClick={() => toggleSection('members')}
              className="w-full flex items-center justify-between text-[14px] font-semibold text-[#081c36] dark:text-slate-100"
            >
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#7589a3]" />
                <span>
                  Thành viên ({conversation.memberCount ?? conversation.members.length})
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#7589a3] transition-transform ${
                  openSections.members ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openSections.members && (
              <div className="mt-2.5 space-y-2">
                {conversation.members.slice(0, 6).map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-2 py-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (member.id !== 'me') onStartDirectChat(member.id);
                      }}
                      className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80"
                    >
                      <Avatar
                        avatarKey={member.avatarKey}
                        customUrl={member.customAvatarUrl}
                        name={member.name}
                        size={32}
                        online={member.online}
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#081c36] dark:text-slate-100 truncate">
                          {member.name}
                        </div>
                        {member.role !== 'Thành viên' && (
                          <div className="text-[11px] text-[#7589a3]">
                            {member.role}
                          </div>
                        )}
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Group Board / Pinned Notes */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => toggleSection('board')}
            className="w-full flex items-center justify-between text-[14px] font-semibold text-[#081c36] dark:text-slate-100"
          >
            <span>Bảng tin nhóm</span>
            <ChevronDown
              className={`w-4 h-4 text-[#7589a3] transition-transform ${
                openSections.board ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openSections.board && (
            <div className="mt-2.5 space-y-1.5">
              {conversation.pinnedMessages.length === 0 ? (
                <p className="text-[12.5px] text-[#7589a3]">
                  Chưa có ghi chú hoặc tin nhắn được ghim.
                </p>
              ) : (
                conversation.pinnedMessages.map((p) => (
                  <div
                    key={p.id}
                    className="text-[12.5px] bg-[#f8fafc] dark:bg-slate-800/60 rounded-md p-2 border border-[#e5e7eb] dark:border-slate-700"
                  >
                    <div className="font-semibold text-[#081c36] dark:text-slate-200">
                      {p.senderName}
                    </div>
                    <p className="text-[#475569] dark:text-slate-300 line-clamp-2 mt-0.5">
                      {p.preview}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Media (Images) */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => toggleSection('media')}
            className="w-full flex items-center justify-between text-[14px] font-semibold text-[#081c36] dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#7589a3]" />
              <span>Ảnh/Video ({sharedImages.length})</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#7589a3] transition-transform ${
                openSections.media ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.media && (
            <div className="mt-2.5">
              {sharedImages.length === 0 ? (
                <p className="text-[12.5px] text-[#7589a3]">
                  Chưa có ảnh nào được chia sẻ trong hội thoại này.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {sharedImages.map((imgMsg) => (
                    <button
                      key={imgMsg.id}
                      type="button"
                      onClick={() =>
                        onOpenLightbox(imgMsg.imageUrl!, imgMsg.imageCaption)
                      }
                      className="aspect-square rounded overflow-hidden border border-[#e5e7eb] dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                    >
                      <Image
                        src={imgMsg.imageUrl!}
                        alt={imgMsg.imageCaption || 'Ảnh đã chia sẻ'}
                        width={120}
                        height={120}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Files */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => toggleSection('files')}
            className="w-full flex items-center justify-between text-[14px] font-semibold text-[#081c36] dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#7589a3]" />
              <span>File ({sharedFiles.length})</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#7589a3] transition-transform ${
                openSections.files ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.files && (
            <div className="mt-2.5 space-y-2">
              {sharedFiles.length === 0 ? (
                <p className="text-[12.5px] text-[#7589a3]">
                  Chưa có file đính kèm nào.
                </p>
              ) : (
                sharedFiles.map((fMsg) => (
                  <button
                    key={fMsg.id}
                    type="button"
                    onClick={() =>
                      onShowToast(`Đang tải xuống ${fMsg.file?.name}...`)
                    }
                    className="w-full flex items-center gap-2.5 p-2 rounded-md hover:bg-[#f3f5f8] dark:hover:bg-slate-800 text-left transition-colors"
                  >
                    <span className="w-8 h-8 rounded bg-[#0068ff]/10 text-[#0068ff] dark:text-[#38bdf8] flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
                      {fMsg.file?.ext}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] font-medium text-[#081c36] dark:text-slate-100 truncate">
                        {fMsg.file?.name}
                      </div>
                      <div className="text-[11px] text-[#7589a3] tabular-nums">
                        {fMsg.file?.size} · {fMsg.timestamp}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Links */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => toggleSection('links')}
            className="w-full flex items-center justify-between text-[14px] font-semibold text-[#081c36] dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#7589a3]" />
              <span>Link ({conversation.sharedLinks.length})</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#7589a3] transition-transform ${
                openSections.links ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.links && (
            <div className="mt-2.5 space-y-2">
              {conversation.sharedLinks.length === 0 ? (
                <p className="text-[12.5px] text-[#7589a3]">
                  Chưa có đường dẫn được chia sẻ.
                </p>
              ) : (
                conversation.sharedLinks.map((lnk) => (
                  <a
                    key={lnk.id}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 p-2 rounded-md hover:bg-[#f3f5f8] dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-[#081c36] dark:text-slate-100 truncate">
                        {lnk.title}
                      </div>
                      <div className="text-[11px] text-[#0068ff] dark:text-[#38bdf8] truncate">
                        {lnk.url}
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[#7589a3] shrink-0" />
                  </a>
                ))
              )}
            </div>
          )}
        </div>

        {/* Security & Actions */}
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => toggleSection('security')}
            className="w-full flex items-center justify-between text-[14px] font-semibold text-[#081c36] dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#7589a3]" />
              <span>Thiết lập bảo mật</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#7589a3] transition-transform ${
                openSections.security ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.security && (
            <div className="mt-2.5 space-y-1">
              <button
                type="button"
                onClick={onClearHistory}
                className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md text-[13px] text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xóa lịch sử trò chuyện</span>
              </button>

              {conversation.type !== 'cloud' && (
                <button
                  type="button"
                  onClick={onDeleteConversation}
                  className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md text-[13px] text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>
                    {conversation.type === 'direct'
                      ? 'Xóa hội thoại'
                      : 'Rời nhóm'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
