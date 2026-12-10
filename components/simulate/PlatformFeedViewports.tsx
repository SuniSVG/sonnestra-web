'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  AtSign,
  BadgeCheck,
  BarChart2,
  FileText,
  Hash,
  Heart,
  Image as ImageIcon,
  Info,
  MessageCircle,
  PanelLeftOpen,
  PanelRight,
  Pencil,
  Phone,
  Pin,
  Plus,
  Repeat2,
  Reply,
  Send,
  SendHorizontal,
  SlidersHorizontal,
  Smile,
  SmilePlus,
  ThumbsUp,
  Trash2,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  QUICK_EMOJIS,
  REACTION_META,
  sanitizeImageCaption,
  ZALO_STICKERS,
} from '@/lib/simulate/zalo-assets';
import type {
  Conversation,
  PlatformMode,
  ReactionKey,
  ZaloMessage,
  ZaloUserProfile,
} from '@/lib/simulate/zalo-types';
import { Avatar } from './Avatar';
import {
  InlineMetricsPopover,
  type MessageMetricsPatch,
} from './InlineMetricsPopover';

interface PlatformFeedViewportsProps {
  mode: Exclude<PlatformMode, 'zalo'>;
  conversation: Conversation;
  profile?: ZaloUserProfile;
  showInfoPanel: boolean;
  showMetricsControls?: boolean;
  showTimestamps?: boolean;
  showSenderNames?: boolean;
  showReadReceipt?: boolean;
  builderCollapsed?: boolean;
  onExpandBuilder?: () => void;
  onToggleInfoPanel: () => void;
  onMobileBack: () => void;
  onSendMessage: (payload: {
    text?: string;
    kind: ZaloMessage['kind'];
    imageUrl?: string;
    stickerId?: string;
    replyTo?: ZaloMessage['replyTo'];
  }) => void;
  onToggleReaction: (messageId: string, reaction: ReactionKey) => void;
  onTogglePinMessage: (message: ZaloMessage) => void;
  onEditMessage?: (message: ZaloMessage) => void;
  onDeleteMessage?: (messageId: string) => void;
  onUpdateMessageMetrics?: (
    messageId: string,
    patch: MessageMetricsPatch
  ) => void;
  onVotePoll: (messageId: string, optionId: string) => void;
  onStartCall: (mode: 'audio' | 'video') => void;
  onOpenLightbox: (imageUrl: string, caption?: string) => void;
  speakingMessageId?: string | null;
}

export function PlatformFeedViewports({
  mode,
  conversation,
  profile,
  showInfoPanel,
  showMetricsControls = true,
  showTimestamps = true,
  showSenderNames = true,
  showReadReceipt = true,
  builderCollapsed = false,
  onExpandBuilder,
  onToggleInfoPanel,
  onMobileBack,
  onSendMessage,
  onToggleReaction,
  onTogglePinMessage,
  onEditMessage,
  onDeleteMessage,
  onUpdateMessageMetrics,
  onVotePoll,
  onStartCall,
  onOpenLightbox,
  speakingMessageId = null,
}: PlatformFeedViewportsProps) {
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ZaloMessage | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(
    null
  );
  const [metricsPopoverMsgId, setMetricsPopoverMsgId] = useState<string | null>(
    null
  );
  const activeMetricsMsgId = showMetricsControls ? metricsPopoverMsgId : null;

  const bottomRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const msgRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages.length, mode]);

  useEffect(() => {
    if (speakingMessageId && msgRefs.current[speakingMessageId]) {
      msgRefs.current[speakingMessageId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [speakingMessageId]);

  const handleSendText = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage({
      kind: 'text',
      text: trimmed,
      replyTo: replyTo
        ? {
            messageId: replyTo.id,
            senderName: replyTo.senderName,
            snippet: replyTo.text || `[${replyTo.kind}]`,
          }
        : undefined,
    });
    setDraft('');
    setReplyTo(null);
    setShowEmoji(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSendMessage({
          kind: 'image',
          imageUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const latestOutgoingId = [...conversation.messages]
    .reverse()
    .find((m) => m.isMe && !m.recalled)?.id;

  const channelSlug = conversation.name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-\p{L}]/gu, '');

  const renderReactionPicker = (msgId: string) =>
    reactionPickerMsgId === msgId ? (
      <div className="absolute bottom-7 right-0 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-full px-2 py-1 shadow-lg flex items-center gap-1 z-30">
        {(Object.keys(REACTION_META) as ReactionKey[]).map((rKey) => (
          <button
            key={rKey}
            type="button"
            title={REACTION_META[rKey].label}
            onClick={() => {
              onToggleReaction(msgId, rKey);
              setReactionPickerMsgId(null);
            }}
            className="w-7 h-7 rounded-full hover:bg-[#f1f3f6] dark:hover:bg-slate-700 hover:scale-110 transition-transform flex items-center justify-center text-base"
          >
            {REACTION_META[rKey].emoji}
          </button>
        ))}
      </div>
    ) : null;

  /* =========================================================================
     1. MESSENGER MODE
     ========================================================================= */
  if (mode === 'messenger') {
    return (
      <main className="flex-1 min-w-0 h-full flex flex-col bg-white dark:bg-[#1c1e21] relative">
        <header className="h-[64px] shrink-0 px-4 border-b border-[#e5e7eb] dark:border-[#2f3031] flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] z-10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onMobileBack}
              aria-label="Quay lại"
              className="md:hidden w-8 h-8 rounded-full flex items-center justify-center text-[#0084ff] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {builderCollapsed && onExpandBuilder && (
              <button
                type="button"
                onClick={onExpandBuilder}
                title="Mở bảng tạo tin"
                aria-label="Mở bảng tạo tin"
                className="hidden md:flex w-8 h-8 rounded-full items-center justify-center text-[#0084ff] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <Avatar
              avatarKey={conversation.avatarKey}
              customUrl={conversation.customAvatarUrl}
              name={conversation.name}
              size={40}
              online
            />

            <div className="min-w-0">
              <h1 className="text-[15px] font-semibold text-[#050505] dark:text-[#e4e6eb] truncate">
                {conversation.name}
              </h1>
              <p className="text-[12px] text-[#65676b] dark:text-[#b0b3b8] truncate">
                {conversation.type === 'direct'
                  ? 'Đang hoạt động'
                  : `${conversation.memberCount ?? conversation.members.length} thành viên`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-[#0084ff]">
            <button
              type="button"
              onClick={() => onStartCall('audio')}
              title="Gọi thoại"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
            >
              <Phone className="w-5 h-5" fill="currentColor" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => onStartCall('video')}
              title="Gọi video"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
            >
              <Video className="w-5 h-5" fill="currentColor" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={onToggleInfoPanel}
              title="Thông tin đoạn chat"
              className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c] ${
                showInfoPanel ? 'bg-[#e7f3ff] dark:bg-[#263951]' : ''
              }`}
            >
              <Info className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {conversation.messages.map((msg, index) => {
            if (msg.kind === 'system') {
              return (
                <div
                  key={msg.id}
                  className="group flex items-center justify-center gap-1.5 py-2 text-[12px] text-[#65676b] dark:text-[#b0b3b8]"
                >
                  <span>{msg.text}</span>
                  {onDeleteMessage && (
                    <button
                      type="button"
                      onClick={() => onDeleteMessage(msg.id)}
                      title="Xóa thông báo"
                      className="opacity-0 group-hover:opacity-100 text-[#65676b] hover:text-[#dc2626] p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            }

            const prevMsg = conversation.messages[index - 1];
            const nextMsg = conversation.messages[index + 1];

            const samePrev =
              prevMsg &&
              prevMsg.kind !== 'system' &&
              prevMsg.isMe === msg.isMe &&
              prevMsg.senderName === msg.senderName &&
              prevMsg.customAvatarUrl === msg.customAvatarUrl;

            const sameNext =
              nextMsg &&
              nextMsg.kind !== 'system' &&
              nextMsg.isMe === msg.isMe &&
              nextMsg.senderName === msg.senderName &&
              nextMsg.customAvatarUrl === msg.customAvatarUrl;

            const isFirst = !samePrev;
            const isLast = !sameNext;
            const hasReactions = msg.reactions.length > 0;
            const cleanCaption = sanitizeImageCaption(msg.imageCaption);

            return (
              <div
                key={msg.id}
                ref={(el) => {
                  msgRefs.current[msg.id] = el;
                }}
                className={`group flex flex-col ${
                  msg.isMe ? 'items-end' : 'items-start'
                } ${isFirst ? 'mt-3' : 'mt-0.5'} ${hasReactions ? 'mb-3.5' : ''}`}
              >
                {showSenderNames &&
                  !msg.isMe &&
                  isFirst &&
                  conversation.type !== 'direct' && (
                    <span className="ml-10 mb-1 text-[11.5px] text-[#65676b] dark:text-[#b0b3b8] flex items-center gap-1.5 flex-wrap">
                      <span>{msg.senderName}</span>
                      {msg.verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#0084ff]" />
                      )}
                      {msg.senderBadge && (
                        <span className="px-1.5 py-0.2 rounded bg-[#0084ff]/15 text-[#0084ff] text-[10px] font-semibold">
                          {msg.senderBadge}
                        </span>
                      )}
                    </span>
                  )}

                <div
                  className={`flex items-end gap-2 max-w-[78%] ${
                    msg.isMe ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {!msg.isMe && (
                    <div className="w-7 shrink-0">
                      {isLast && (
                        <Avatar
                          avatarKey={msg.senderAvatar}
                          customUrl={msg.customAvatarUrl}
                          name={msg.senderName}
                          size={28}
                        />
                      )}
                    </div>
                  )}

                  <div className="relative flex items-center gap-1.5">
                    <div
                      className={`opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 ${
                        msg.isMe ? 'order-first' : 'order-last'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setReactionPickerMsgId(
                            reactionPickerMsgId === msg.id ? null : msg.id
                          )
                        }
                        title="Thả cảm xúc"
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[#65676b] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
                      >
                        <Smile className="w-4 h-4" />
                      </button>
                      {showMetricsControls && onUpdateMessageMetrics && (
                        <button
                          type="button"
                          onClick={() =>
                            setMetricsPopoverMsgId(
                              metricsPopoverMsgId === msg.id ? null : msg.id
                            )
                          }
                          title="Đặt số cảm xúc, tim, bình luận"
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#65676b] hover:text-[#0084ff] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onEditMessage && (
                        <button
                          type="button"
                          onClick={() => onEditMessage(msg)}
                          title="Chỉnh sửa tin nhắn"
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#65676b] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id)}
                          title="Xóa"
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#65676b] hover:text-[#dc2626] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div
                      className={`relative text-[14.5px] leading-[1.38] transition-shadow ${
                        msg.kind === 'image' && !msg.text && !cleanCaption
                          ? 'overflow-visible'
                          : `px-3.5 py-2 rounded-[18px] ${
                              msg.isMe
                                ? 'bg-[#0084ff] text-white'
                                : 'bg-[#f0f0f0] dark:bg-[#3e4042] text-[#050505] dark:text-[#e4e6eb]'
                            }`
                      } ${
                        msg.id === speakingMessageId
                          ? 'ring-2 ring-[#0084ff] ring-offset-2 ring-offset-white dark:ring-offset-[#18191a]'
                          : ''
                      }`}
                    >
                      {msg.id === speakingMessageId && (
                        <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-black/15 px-2 py-0.5 text-[10.5px] font-semibold">
                          <Volume2 className="w-3 h-3 animate-pulse" />
                          <span>Đang đọc</span>
                        </div>
                      )}
                      {msg.replyTo && (
                        <div className="mb-1 px-2.5 py-1 rounded-xl bg-black/10 text-[12px] opacity-85">
                          <span className="font-semibold">
                            {msg.replyTo.senderName}:{' '}
                          </span>
                          {msg.replyTo.snippet}
                        </div>
                      )}

                      {msg.recalled ? (
                        <span className="italic opacity-70">
                          Tin nhắn đã thu hồi
                        </span>
                      ) : msg.kind === 'image' && msg.imageUrl ? (
                        <div className="space-y-1.5">
                          {msg.text && (
                            <div className="whitespace-pre-wrap break-words">
                              {msg.text}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onOpenLightbox(msg.imageUrl!, cleanCaption)
                            }
                            className="block rounded-[18px] overflow-hidden border border-black/10"
                          >
                            <Image
                              src={msg.imageUrl}
                              alt={cleanCaption || 'Ảnh'}
                              width={260}
                              height={240}
                              referrerPolicy="no-referrer"
                              className="max-w-[260px] max-h-[240px] w-auto h-auto object-cover"
                            />
                          </button>
                          {cleanCaption && (
                            <div className="text-[12px] opacity-90">
                              {cleanCaption}
                            </div>
                          )}
                        </div>
                      ) : msg.kind === 'file' && msg.file ? (
                        <div className="flex items-center gap-2.5 min-w-[180px]">
                          <div className="w-8 h-8 rounded-lg bg-black/10 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold truncate">
                              {msg.file.name}
                            </div>
                            <div className="text-[11px] opacity-75">
                              {msg.file.size} · {msg.file.ext}
                            </div>
                          </div>
                        </div>
                      ) : msg.kind === 'sticker' ? (
                        <span className="text-4xl">
                          {ZALO_STICKERS.find((s) => s.id === msg.stickerId)
                            ?.emoji || '👌'}
                        </span>
                      ) : msg.kind === 'poll' && msg.poll ? (
                        <div className="min-w-[220px] space-y-2">
                          <div className="font-semibold">
                            {msg.poll.question}
                          </div>
                          {msg.poll.options.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => onVotePoll(msg.id, o.id)}
                              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-black/10 text-[13px]"
                            >
                              <span>{o.text}</span>
                              <span className="tabular-nums font-semibold">
                                {o.votes}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap break-words">
                          {msg.text || msg.file?.name || msg.contactCard?.name}
                        </div>
                      )}

                      {hasReactions && (
                        <div className="absolute -bottom-2.5 right-1 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white dark:bg-[#242526] border border-black/8 dark:border-[#3e4042] shadow-sm text-[11.5px] text-[#050505] dark:text-[#e4e6eb] tabular-nums z-10">
                          {msg.reactions.map((r) => (
                            <button
                              key={r.key}
                              type="button"
                              onClick={() => onToggleReaction(msg.id, r.key)}
                              className="inline-flex items-center gap-0.5"
                            >
                              <span>{REACTION_META[r.key].emoji}</span>
                              {r.count > 1 && <span>{r.count}</span>}
                            </button>
                          ))}
                        </div>
                      )}

                      {renderReactionPicker(msg.id)}
                      {activeMetricsMsgId === msg.id && onUpdateMessageMetrics && (
                        <InlineMetricsPopover
                          message={msg}
                          align={msg.isMe ? 'right' : 'left'}
                          placement={index < 2 ? 'bottom' : 'top'}
                          onUpdateMetrics={onUpdateMessageMetrics}
                          onClose={() => setMetricsPopoverMsgId(null)}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {showReadReceipt && msg.isMe && msg.id === latestOutgoingId && (
                  <span className="mt-1 mr-1 text-[11px] text-[#65676b] dark:text-[#b0b3b8]">
                    {msg.status === 'seen' ? 'Đã xem' : 'Đã gửi'}
                  </span>
                )}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <footer className="px-3 py-2.5 border-t border-[#e5e7eb] dark:border-[#2f3031] flex items-center gap-2 relative">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            title="Tải ảnh lên"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#0084ff] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
          >
            <Plus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            title="Chọn ảnh"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#0084ff] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
          >
            <ImageIcon className="w-5 h-5" />
          </button>

          <div className="flex-1 flex items-center bg-[#f0f2f5] dark:bg-[#3a3b3c] rounded-full px-3.5 py-1.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendText();
              }}
              placeholder="Aa"
              className="flex-1 bg-transparent text-[14.5px] text-[#050505] dark:text-[#e4e6eb] placeholder:text-[#65676b] dark:placeholder:text-[#b0b3b8] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowEmoji((p) => !p)}
              className="text-[#0084ff] ml-1.5"
            >
              <Smile className="w-5 h-5" />
            </button>
          </div>

          {showEmoji && (
            <div className="absolute bottom-14 right-4 bg-white dark:bg-[#242526] border border-[#e5e7eb] dark:border-[#3e4042] rounded-xl p-2.5 shadow-xl grid grid-cols-6 gap-1 z-30">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDraft((d) => d + em)}
                  className="w-8 h-8 rounded hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c] text-lg"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {draft.trim() ? (
            <button
              type="button"
              onClick={handleSendText}
              aria-label="Gửi"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0084ff] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
            >
              <SendHorizontal className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSendMessage({ kind: 'text', text: '👍' })}
              aria-label="Thích"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0084ff] hover:bg-[#f0f2f5] dark:hover:bg-[#3a3b3c]"
            >
              <ThumbsUp className="w-5 h-5" fill="currentColor" />
            </button>
          )}
        </footer>
      </main>
    );
  }

  /* =========================================================================
     2. DISCORD MODE
     ========================================================================= */
  if (mode === 'discord') {
    return (
      <main className="flex-1 min-w-0 h-full flex flex-col bg-white dark:bg-[#313338] text-[#2e3338] dark:text-[#dbdee1] relative">
        <header className="h-[52px] shrink-0 px-4 border-b border-[#e3e5e8] dark:border-[#1e1f22] flex items-center justify-between gap-4 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onMobileBack}
              aria-label="Quay lại"
              className="md:hidden w-8 h-8 rounded flex items-center justify-center text-[#4e5058] dark:text-[#b5bac1]"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {builderCollapsed && onExpandBuilder && (
              <button
                type="button"
                onClick={onExpandBuilder}
                title="Mở bảng tạo tin"
                aria-label="Mở bảng tạo tin"
                className="hidden md:flex w-8 h-8 rounded items-center justify-center text-[#4e5058] dark:text-[#b5bac1] hover:text-[#060607] dark:hover:text-white"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <Hash className="w-5 h-5 text-[#80848e] shrink-0" />
            <h1 className="text-[15.5px] font-bold text-[#060607] dark:text-white truncate">
              {channelSlug || conversation.name}
            </h1>
            <span className="hidden sm:inline-block h-4 w-[1px] bg-[#e3e5e8] dark:bg-[#3f4147] mx-1" />
            <span className="hidden sm:inline text-[13px] text-[#5c5e66] dark:text-[#949ba4] truncate">
              {conversation.type === 'direct'
                ? 'Tin nhắn trực tiếp'
                : `${conversation.memberCount ?? conversation.members.length} thành viên`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[#4e5058] dark:text-[#b5bac1]">
            <button
              type="button"
              onClick={onToggleInfoPanel}
              title="Danh sách thành viên & thông tin"
              className={`p-1.5 rounded hover:text-[#060607] dark:hover:text-white ${
                showInfoPanel ? 'text-[#060607] dark:text-white' : ''
              }`}
            >
              <Users className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto py-4 space-y-0.5">
          {conversation.messages.map((msg, index) => {
            if (msg.kind === 'system') {
              return (
                <div
                  key={msg.id}
                  className="group px-4 py-2 text-[13px] text-[#5c5e66] dark:text-[#949ba4] flex items-center justify-between gap-2"
                >
                  <span>→ {msg.text}</span>
                  {onDeleteMessage && (
                    <button
                      type="button"
                      onClick={() => onDeleteMessage(msg.id)}
                      title="Xóa thông báo"
                      className="opacity-0 group-hover:opacity-100 text-[#5c5e66] hover:text-[#da373c] p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            }

            const prevMsg = conversation.messages[index - 1];
            const isSamePrev =
              prevMsg &&
              prevMsg.kind !== 'system' &&
              prevMsg.isMe === msg.isMe &&
              prevMsg.senderName === msg.senderName &&
              prevMsg.customAvatarUrl === msg.customAvatarUrl;
            const cleanCaption = sanitizeImageCaption(msg.imageCaption);

            return (
              <div
                key={msg.id}
                ref={(el) => {
                  msgRefs.current[msg.id] = el;
                }}
                className={`group relative px-4 py-1 hover:bg-[#f2f3f5] dark:hover:bg-[#2e3035] transition-colors ${
                  !isSamePrev ? 'mt-3.5 pt-1.5' : ''
                } ${
                  msg.id === speakingMessageId
                    ? 'bg-[#5865f2]/10 dark:bg-[#5865f2]/15 border-l-2 border-[#5865f2]'
                    : ''
                }`}
              >
                {/* Floating Top-Right Hover Toolbar */}
                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-3.5 right-4 bg-white dark:bg-[#313338] border border-[#e3e5e8] dark:border-[#1e1f22] rounded-md shadow-md flex items-center p-0.5 gap-0.5 z-20">
                  <button
                    type="button"
                    onClick={() =>
                      setReactionPickerMsgId(
                        reactionPickerMsgId === msg.id ? null : msg.id
                      )
                    }
                    title="Thêm cảm xúc"
                    className="p-1.5 rounded hover:bg-[#ebedef] dark:hover:bg-[#404249] text-[#4e5058] dark:text-[#b5bac1]"
                  >
                    <SmilePlus className="w-4 h-4" />
                  </button>
                  {showMetricsControls && onUpdateMessageMetrics && (
                    <button
                      type="button"
                      onClick={() =>
                        setMetricsPopoverMsgId(
                          metricsPopoverMsgId === msg.id ? null : msg.id
                        )
                      }
                      title="Đặt số cảm xúc & tương tác"
                      className="p-1.5 rounded hover:bg-[#ebedef] dark:hover:bg-[#404249] text-[#4e5058] dark:text-[#b5bac1]"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onEditMessage && (
                    <button
                      type="button"
                      onClick={() => onEditMessage(msg)}
                      title="Chỉnh sửa tin nhắn"
                      className="p-1.5 rounded hover:bg-[#ebedef] dark:hover:bg-[#404249] text-[#4e5058] dark:text-[#b5bac1]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReplyTo(msg)}
                    title="Trả lời"
                    className="p-1.5 rounded hover:bg-[#ebedef] dark:hover:bg-[#404249] text-[#4e5058] dark:text-[#b5bac1]"
                  >
                    <Reply className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePinMessage(msg)}
                    title="Ghim"
                    className="p-1.5 rounded hover:bg-[#ebedef] dark:hover:bg-[#404249] text-[#4e5058] dark:text-[#b5bac1]"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  {onDeleteMessage && (
                    <button
                      type="button"
                      onClick={() => onDeleteMessage(msg.id)}
                      title="Xóa"
                      className="p-1.5 rounded hover:bg-[#ebedef] dark:hover:bg-[#404249] text-[#da373c]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {renderReactionPicker(msg.id)}

                <div className="flex items-start gap-4 relative">
                  <div className="w-10 shrink-0 flex justify-center">
                    {!isSamePrev ? (
                      <Avatar
                        avatarKey={msg.senderAvatar}
                        customUrl={msg.customAvatarUrl}
                        name={msg.senderName}
                        size={40}
                      />
                    ) : (
                      <span className="opacity-0 group-hover:opacity-100 text-[10.5px] text-[#5c5e66] dark:text-[#949ba4] tabular-nums mt-1 select-none">
                        {msg.timestamp}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 relative">
                    {!isSamePrev && (
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        {showSenderNames && (
                          <span
                            className={`text-[15px] font-semibold ${
                              msg.isMe
                                ? 'text-[#00a8fc]'
                                : 'text-[#060607] dark:text-white'
                            }`}
                          >
                            {msg.senderName}
                          </span>
                        )}
                        {msg.verified && (
                          <BadgeCheck className="w-4 h-4 text-[#5865f2] shrink-0" />
                        )}
                        {msg.senderBadge && (
                          <span className="px-1.5 py-0.5 rounded bg-[#5865f2] text-white text-[10px] font-bold uppercase tracking-wide leading-none">
                            {msg.senderBadge}
                          </span>
                        )}
                        {showTimestamps && (
                          <span className="text-[11.5px] text-[#5c5e66] dark:text-[#949ba4] tabular-nums">
                            Hôm nay lúc {msg.timestamp}
                          </span>
                        )}
                      </div>
                    )}

                    {msg.replyTo && (
                      <div className="mb-1 text-[12.5px] text-[#5c5e66] dark:text-[#b5bac1] flex items-center gap-1.5">
                        <Reply className="w-3 h-3" />
                        <span className="font-medium">
                          @{msg.replyTo.senderName}
                        </span>
                        <span className="truncate opacity-80">
                          {msg.replyTo.snippet}
                        </span>
                      </div>
                    )}

                    {msg.recalled ? (
                      <span className="italic text-[14px] text-[#80848e]">
                        Tin nhắn đã bị xóa
                      </span>
                    ) : (
                      <>
                        {msg.text && (
                          <div className="text-[15px] leading-[1.45] whitespace-pre-wrap break-words">
                            {msg.text}
                          </div>
                        )}
                        {msg.kind === 'image' && msg.imageUrl && (
                          <div className="mt-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenLightbox(msg.imageUrl!, cleanCaption)
                              }
                              className="block rounded-lg overflow-hidden border border-black/10 dark:border-white/10"
                            >
                              <Image
                                src={msg.imageUrl}
                                alt={cleanCaption || 'Ảnh'}
                                width={340}
                                height={280}
                                referrerPolicy="no-referrer"
                                className="max-w-[340px] max-h-[280px] w-auto h-auto object-cover"
                              />
                            </button>
                            {cleanCaption && (
                              <div className="text-[12px] text-[#5c5e66] dark:text-[#949ba4] mt-1">
                                {cleanCaption}
                              </div>
                            )}
                          </div>
                        )}
                        {msg.kind === 'file' && msg.file && (
                          <div className="mt-1.5 max-w-sm rounded-lg border border-[#e3e5e8] dark:border-[#1e1f22] bg-[#f2f3f5] dark:bg-[#2b2d31] px-3 py-2.5 flex items-center gap-2.5">
                            <FileText className="w-6 h-6 text-[#5865f2] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold truncate text-[#0068ff] dark:text-[#00a8fc]">
                                {msg.file.name}
                              </div>
                              <div className="text-[11.5px] text-[#5c5e66] dark:text-[#949ba4]">
                                {msg.file.size} · {msg.file.ext}
                              </div>
                            </div>
                          </div>
                        )}
                        {msg.kind === 'sticker' && (
                          <div className="mt-1 text-5xl leading-none">
                            {ZALO_STICKERS.find((s) => s.id === msg.stickerId)
                              ?.emoji || '👌'}
                          </div>
                        )}
                        {msg.kind === 'poll' && msg.poll && (
                          <div className="mt-1.5 max-w-sm rounded-lg border border-[#e3e5e8] dark:border-[#1e1f22] bg-[#f2f3f5] dark:bg-[#2b2d31] p-3 space-y-2">
                            <div className="text-[14px] font-semibold flex items-center gap-1.5">
                              <BarChart2 className="w-4 h-4 text-[#5865f2]" />
                              <span>{msg.poll.question}</span>
                            </div>
                            {msg.poll.options.map((o) => (
                              <button
                                key={o.id}
                                type="button"
                                onClick={() => onVotePoll(msg.id, o.id)}
                                className="w-full flex items-center justify-between px-3 py-1.5 rounded bg-white dark:bg-[#313338] text-[13px]"
                              >
                                <span>{o.text}</span>
                                <span className="tabular-nums font-semibold">
                                  {o.votes}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {/* Discord Reaction Chips + Direct Counter Button */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {msg.reactions.map((r) => (
                        <button
                          key={r.key}
                          type="button"
                          onClick={() => onToggleReaction(msg.id, r.key)}
                          className={`px-2 py-0.5 rounded-[6px] border text-[13px] flex items-center gap-1.5 tabular-nums transition-colors ${
                            r.userReacted
                              ? 'bg-[#5865f2]/15 border-[#5865f2] text-[#5865f2] dark:text-white'
                              : 'bg-[#f2f3f5] dark:bg-[#2b2d31] border-transparent hover:border-[#c4c9ce] dark:hover:border-[#4e5058]'
                          }`}
                        >
                          <span>{REACTION_META[r.key].emoji}</span>
                          <span className="text-[12px] font-semibold">
                            {r.count}
                          </span>
                        </button>
                      ))}

                      {(msg.commentCount ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!showMetricsControls) return;
                            setMetricsPopoverMsgId(
                              metricsPopoverMsgId === msg.id ? null : msg.id
                            );
                          }}
                          className="px-2 py-0.5 rounded-[6px] bg-[#f2f3f5] dark:bg-[#2b2d31] text-[12px] text-[#5865f2] font-medium tabular-nums"
                        >
                          💬 {msg.commentCount} trả lời
                        </button>
                      )}

                      {showMetricsControls && onUpdateMessageMetrics && (
                        <button
                          type="button"
                          onClick={() =>
                            setMetricsPopoverMsgId(
                              metricsPopoverMsgId === msg.id ? null : msg.id
                            )
                          }
                          title="Đặt số emote"
                          className="opacity-0 group-hover:opacity-100 px-1.5 py-0.5 rounded-[6px] bg-[#f2f3f5] dark:bg-[#2b2d31] text-[11.5px] text-[#5c5e66] dark:text-[#949ba4] hover:text-[#060607] dark:hover:text-white transition-opacity"
                        >
                          Đặt số
                        </button>
                      )}
                    </div>

                    {activeMetricsMsgId === msg.id && onUpdateMessageMetrics && (
                      <InlineMetricsPopover
                        message={msg}
                        align="left"
                        placement={index < 2 ? 'bottom' : 'top'}
                        onUpdateMetrics={onUpdateMessageMetrics}
                        onClose={() => setMetricsPopoverMsgId(null)}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <footer className="px-4 pb-4 pt-1 shrink-0 relative">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {replyTo && (
            <div className="mb-1 px-3 py-1.5 rounded-t-lg bg-[#f2f3f5] dark:bg-[#2b2d31] flex items-center justify-between text-[12px]">
              <span>
                Đang trả lời <strong>{replyTo.senderName}</strong>
              </span>
              <button type="button" onClick={() => setReplyTo(null)}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="rounded-lg bg-[#ebedef] dark:bg-[#383a40] px-3.5 py-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Tải ảnh lên"
              className="w-6 h-6 rounded-full bg-[#4e5058] dark:bg-[#b5bac1] text-white dark:text-[#313338] flex items-center justify-center hover:opacity-85 shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
            </button>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendText();
              }}
              placeholder={`Nhắn #${channelSlug || conversation.name}`}
              className="flex-1 bg-transparent text-[14.5px] text-[#2e3338] dark:text-[#dbdee1] placeholder:text-[#6d6f78] dark:placeholder:text-[#949ba4] focus:outline-none"
            />

            <button
              type="button"
              onClick={() => setShowEmoji((p) => !p)}
              className="text-[#4e5058] dark:text-[#b5bac1] hover:text-[#060607] dark:hover:text-white"
            >
              <Smile className="w-5 h-5" />
            </button>

            {draft.trim() && (
              <button
                type="button"
                onClick={handleSendText}
                className="text-[#5865f2] hover:opacity-80"
              >
                <SendHorizontal className="w-5 h-5" />
              </button>
            )}
          </div>

          {showEmoji && (
            <div className="absolute bottom-16 right-6 bg-white dark:bg-[#2b2d31] border border-[#e3e5e8] dark:border-[#1e1f22] rounded-xl p-2.5 shadow-xl grid grid-cols-6 gap-1 z-30">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDraft((d) => d + em)}
                  className="w-8 h-8 rounded hover:bg-[#ebedef] dark:hover:bg-[#383a40] text-lg"
                >
                  {em}
                </button>
              ))}
            </div>
          )}
        </footer>
      </main>
    );
  }

  /* =========================================================================
     3. THREADS MODE (with inline Heart, Comment, Repost, Share, & Emote counters)
     ========================================================================= */
  return (
    <main className="flex-1 min-w-0 h-full flex flex-col bg-white dark:bg-[#101010] text-[#0f172a] dark:text-[#f5f5f5] relative">
      <header className="h-[60px] shrink-0 px-4 border-b border-[#e5e5e5] dark:border-[#262626] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onMobileBack}
            aria-label="Quay lại"
            className="md:hidden w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {builderCollapsed && onExpandBuilder && (
            <button
              type="button"
              onClick={onExpandBuilder}
              title="Mở bảng tạo tin"
              aria-label="Mở bảng tạo tin"
              className="hidden md:flex w-8 h-8 rounded-full items-center justify-center text-[#737373] hover:text-[#0f172a] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] flex items-center justify-center shrink-0">
              <AtSign className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[15.5px] font-bold leading-tight truncate">
                {conversation.name}
              </h1>
              <p className="text-[11.5px] text-[#737373] tabular-nums truncate">
                Threads · {conversation.memberCount ?? conversation.members.length}{' '}
                thành viên
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleInfoPanel}
            title="Thông tin"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#737373] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <PanelRight className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[620px] mx-auto w-full divide-y divide-[#e5e5e5] dark:divide-[#262626]">
          {conversation.messages.map((msg, index) => {
            if (msg.kind === 'system') {
              return (
                <div
                  key={msg.id}
                  className="group px-4 py-3 flex items-center justify-center gap-2 text-[12px] text-[#737373]"
                >
                  <span>{msg.text}</span>
                  {onDeleteMessage && (
                    <button
                      type="button"
                      onClick={() => onDeleteMessage(msg.id)}
                      title="Xóa thông báo"
                      className="opacity-0 group-hover:opacity-100 hover:text-[#dc2626] p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            }

            const nextMsg = conversation.messages[index + 1];
            const connectsNext =
              nextMsg &&
              nextMsg.kind !== 'system' &&
              nextMsg.senderName === msg.senderName &&
              nextMsg.isMe === msg.isMe;

            const loveReaction = msg.reactions.find((r) => r.key === 'love');
            const heartCount = loveReaction?.count ?? 0;
            const heartActive = loveReaction?.userReacted ?? false;
            const otherReactions = msg.reactions.filter((r) => r.key !== 'love');
            const commentCount = msg.commentCount ?? 0;
            const repostCount = msg.repostCount ?? 0;
            const shareCount = msg.shareCount ?? 0;
            const cleanCaption = sanitizeImageCaption(msg.imageCaption);

            return (
              <article
                key={msg.id}
                ref={(el) => {
                  msgRefs.current[msg.id] = el;
                }}
                className={`group px-4 py-4 flex items-stretch gap-3 relative hover:bg-black/[0.015] dark:hover:bg-white/[0.02] transition-colors ${
                  msg.id === speakingMessageId
                    ? 'bg-[#0068ff]/[0.06] dark:bg-sky-500/10 ring-1 ring-inset ring-[#0068ff]/40'
                    : ''
                }`}
              >
                {/* Avatar + Thread Connector Line */}
                <div className="w-10 shrink-0 flex flex-col items-center">
                  <Avatar
                    avatarKey={msg.senderAvatar}
                    customUrl={msg.customAvatarUrl}
                    name={msg.senderName}
                    size={38}
                  />
                  {connectsNext && (
                    <div className="w-[2px] flex-1 bg-[#e5e5e5] dark:bg-[#333333] mt-2 rounded-full" />
                  )}
                </div>

                {/* Post Content */}
                <div className="flex-1 min-w-0 relative">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="text-[14.5px] font-semibold truncate">
                        {msg.senderName}
                      </span>
                      {msg.verified && (
                        <BadgeCheck className="w-4 h-4 text-[#0095f6] shrink-0" />
                      )}
                      {msg.senderBadge && (
                        <span className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10 text-[10.5px] font-semibold text-[#525252] dark:text-[#d4d4d4]">
                          {msg.senderBadge}
                        </span>
                      )}
                      {showTimestamps && (
                        <span className="text-[12.5px] text-[#737373] tabular-nums shrink-0">
                          {msg.timestamp}
                        </span>
                      )}
                    </div>

                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      {onEditMessage && (
                        <button
                          type="button"
                          onClick={() => onEditMessage(msg)}
                          title="Chỉnh sửa bài đăng"
                          className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#737373]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id)}
                          title="Xóa"
                          className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#737373] hover:text-[#dc2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {msg.recalled ? (
                    <p className="mt-1 italic text-[14px] text-[#737373]">
                      Bài đăng đã được gỡ
                    </p>
                  ) : (
                    <>
                      {msg.replyTo && (
                        <div className="mt-1.5 px-3 py-1.5 rounded-lg border border-[#e5e5e5] dark:border-[#262626] bg-[#fafafa] dark:bg-[#171717] text-[12.5px]">
                          <span className="font-semibold">
                            {msg.replyTo.senderName}:{' '}
                          </span>
                          <span className="text-[#737373]">
                            {msg.replyTo.snippet}
                          </span>
                        </div>
                      )}

                      {msg.text && (
                        <p className="mt-1 text-[15px] leading-[1.48] whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      )}

                      {msg.kind === 'image' && msg.imageUrl && (
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenLightbox(msg.imageUrl!, cleanCaption)
                            }
                            className="block rounded-xl overflow-hidden border border-[#e5e5e5] dark:border-[#262626]"
                          >
                            <Image
                              src={msg.imageUrl}
                              alt={cleanCaption || 'Ảnh'}
                              width={480}
                              height={360}
                              referrerPolicy="no-referrer"
                              className="max-w-full max-h-[340px] w-auto h-auto object-cover"
                            />
                          </button>
                          {cleanCaption && (
                            <p className="mt-1 text-[12.5px] text-[#737373]">
                              {cleanCaption}
                            </p>
                          )}
                        </div>
                      )}

                      {msg.kind === 'file' && msg.file && (
                        <div className="mt-2 rounded-xl border border-[#e5e5e5] dark:border-[#262626] px-3 py-2.5 flex items-center gap-2.5 bg-[#fafafa] dark:bg-[#171717]">
                          <FileText className="w-5 h-5 text-[#737373] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold truncate">
                              {msg.file.name}
                            </div>
                            <div className="text-[11.5px] text-[#737373]">
                              {msg.file.size} · {msg.file.ext}
                            </div>
                          </div>
                        </div>
                      )}

                      {msg.kind === 'sticker' && (
                        <div className="mt-2 text-5xl leading-none">
                          {ZALO_STICKERS.find((s) => s.id === msg.stickerId)
                            ?.emoji || '👌'}
                        </div>
                      )}
                    </>
                  )}

                  {/* Threads Engagement Bar: Heart, Comment, Repost, Share + Direct Count Editor */}
                  <div className="mt-3 flex items-center flex-wrap gap-4 text-[#525252] dark:text-[#a3a3a3] relative">
                    {/* Heart / Tim */}
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleReaction(msg.id, 'love')}
                        title="Thả tim"
                        className="hover:text-[#ef4444] transition-colors"
                      >
                        <Heart
                          className="w-[18px] h-[18px]"
                          fill={heartActive ? '#ef4444' : 'none'}
                          stroke={heartActive ? '#ef4444' : 'currentColor'}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!showMetricsControls) return;
                          setMetricsPopoverMsgId(
                            metricsPopoverMsgId === msg.id ? null : msg.id
                          );
                        }}
                        title={showMetricsControls ? 'Nhấn để đặt số Tim' : undefined}
                        className={`text-[12.5px] tabular-nums ${
                          showMetricsControls ? 'hover:underline cursor-pointer' : 'cursor-default'
                        } ${
                          heartActive
                            ? 'text-[#ef4444] font-medium'
                            : 'text-[#737373]'
                        }`}
                      >
                        {heartCount}
                      </button>
                    </div>

                    {/* Comment / Bình luận */}
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        title="Bình luận"
                        className="hover:text-[#0f172a] dark:hover:text-white transition-colors"
                      >
                        <MessageCircle className="w-[18px] h-[18px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!showMetricsControls) return;
                          setMetricsPopoverMsgId(
                            metricsPopoverMsgId === msg.id ? null : msg.id
                          );
                        }}
                        title={showMetricsControls ? 'Nhấn để đặt số bình luận' : undefined}
                        className={`text-[12.5px] text-[#737373] tabular-nums ${
                          showMetricsControls ? 'hover:underline cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        {commentCount}
                      </button>
                    </div>

                    {/* Repost / Đăng lại */}
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMessageMetrics?.(msg.id, {
                            repostCount: repostCount + 1,
                          })
                        }
                        title="Đăng lại"
                        className="hover:text-[#16a34a] transition-colors"
                      >
                        <Repeat2 className="w-[18px] h-[18px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!showMetricsControls) return;
                          setMetricsPopoverMsgId(
                            metricsPopoverMsgId === msg.id ? null : msg.id
                          );
                        }}
                        title={showMetricsControls ? 'Nhấn để đặt số đăng lại' : undefined}
                        className={`text-[12.5px] text-[#737373] tabular-nums ${
                          showMetricsControls ? 'hover:underline cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        {repostCount}
                      </button>
                    </div>

                    {/* Share / Chia sẻ */}
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setReactionPickerMsgId(
                            reactionPickerMsgId === msg.id ? null : msg.id
                          )
                        }
                        title="Chọn cảm xúc khác"
                        className="hover:text-[#0f172a] dark:hover:text-white transition-colors"
                      >
                        <Send className="w-[17px] h-[17px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!showMetricsControls) return;
                          setMetricsPopoverMsgId(
                            metricsPopoverMsgId === msg.id ? null : msg.id
                          );
                        }}
                        title={showMetricsControls ? 'Nhấn để đặt số chia sẻ' : undefined}
                        className={`text-[12.5px] text-[#737373] tabular-nums ${
                          showMetricsControls ? 'hover:underline cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        {shareCount}
                      </button>
                    </div>

                    {/* Extra Emotes */}
                    {otherReactions.map((r) => (
                      <button
                        key={r.key}
                        type="button"
                        onClick={() => {
                          if (showMetricsControls) {
                            setMetricsPopoverMsgId(
                              metricsPopoverMsgId === msg.id ? null : msg.id
                            );
                          } else {
                            onToggleReaction(msg.id, r.key);
                          }
                        }}
                        title={
                          showMetricsControls
                            ? 'Nhấn để chỉnh số cảm xúc'
                            : REACTION_META[r.key].label
                        }
                        className="px-2 py-0.5 rounded-full bg-[#f5f5f5] dark:bg-[#1e1e1e] border border-[#e5e5e5] dark:border-[#333333] text-[12px] text-[#0f172a] dark:text-[#f5f5f5] flex items-center gap-1 tabular-nums"
                      >
                        <span>{REACTION_META[r.key].emoji}</span>
                        <span>{r.count}</span>
                      </button>
                    ))}

                    {/* Direct Inline Set Metrics Trigger */}
                    {showMetricsControls && onUpdateMessageMetrics && (
                      <button
                        type="button"
                        onClick={() =>
                          setMetricsPopoverMsgId(
                            metricsPopoverMsgId === msg.id ? null : msg.id
                          )
                        }
                        title="Đặt số tim, comment, đăng lại & cảm xúc"
                        className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#e5e5e5] dark:border-[#333333] text-[11.5px] font-medium text-[#737373] hover:text-[#0f172a] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Đặt số</span>
                      </button>
                    )}

                    {renderReactionPicker(msg.id)}
                    {activeMetricsMsgId === msg.id && onUpdateMessageMetrics && (
                      <InlineMetricsPopover
                        message={msg}
                        align="left"
                        placement={index < 2 ? 'bottom' : 'top'}
                        onUpdateMetrics={onUpdateMessageMetrics}
                        onClose={() => setMetricsPopoverMsgId(null)}
                      />
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      <footer className="border-t border-[#e5e5e5] dark:border-[#262626] shrink-0">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <div className="max-w-[620px] mx-auto w-full px-4 py-3 flex items-center gap-3">
          <Avatar
            avatarKey={profile?.avatarKey ?? 'minh_tuan'}
            customUrl={profile?.customAvatarUrl}
            name={profile?.name ?? 'Bạn'}
            size={34}
          />
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSendText();
            }}
            placeholder={
              replyTo
                ? `Trả lời ${replyTo.senderName}...`
                : `Bắt đầu thread trong ${conversation.name}...`
            }
            className="flex-1 bg-transparent text-[14.5px] placeholder:text-[#737373] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            title="Đính kèm ảnh"
            className="text-[#737373] hover:text-[#0f172a] dark:hover:text-white"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={handleSendText}
            className="px-4 py-1.5 rounded-full bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] disabled:opacity-35 text-[13px] font-semibold transition-opacity"
          >
            Đăng
          </button>
        </div>
      </footer>
    </main>
  );
}
