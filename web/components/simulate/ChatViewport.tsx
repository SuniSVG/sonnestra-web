'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BarChart2,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Code2,
  Contact2,
  Copy,
  Download,
  FileText,
  Forward,
  Image as ImageIcon,
  MessageSquareQuote,
  MoreHorizontal,
  PanelLeftOpen,
  PanelRight,
  Paperclip,
  Pencil,
  Phone,
  Pin,
  PinOff,
  Reply,
  RotateCcw,
  Search,
  SendHorizontal,
  SlidersHorizontal,
  Smile,
  SmilePlus,
  Tag,
  ThumbsUp,
  Trash2,
  Type,
  UserPlus,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  InlineMetricsPopover,
  type MessageMetricsPatch,
} from './InlineMetricsPopover';
import type {
  ContactPerson,
  Conversation,
  LabelCategory,
  PlatformMode,
  ReactionKey,
  ZaloMessage,
  ZaloUserProfile,
} from '@/lib/simulate/zalo-types';
import { PlatformFeedViewports } from './PlatformFeedViewports';
import {
  QUICK_EMOJIS,
  QUICK_REPLIES,
  REACTION_META,
  sanitizeImageCaption,
  ZALO_STICKERS,
} from '@/lib/simulate/zalo-assets';
import { Avatar } from './Avatar';

interface ChatViewportProps {
  platformMode?: PlatformMode;
  conversation: Conversation;
  contacts: ContactPerson[];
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
    imageCaption?: string;
    file?: ZaloMessage['file'];
    stickerId?: string;
    contactCard?: ZaloMessage['contactCard'];
    replyTo?: ZaloMessage['replyTo'];
  }) => void;
  onToggleReaction: (messageId: string, reaction: ReactionKey) => void;
  onTogglePinMessage: (message: ZaloMessage) => void;
  onUnpinItem: (pinId: string) => void;
  onRecallMessage: (messageId: string) => void;
  onForwardMessage: (message: ZaloMessage) => void;
  onVotePoll: (messageId: string, optionId: string) => void;
  onOpenPollModal: () => void;
  onOpenTodoModal: () => void;
  onOpenAddMember: () => void;
  onStartCall: (mode: 'audio' | 'video') => void;
  onOpenLightbox: (imageUrl: string, caption?: string) => void;
  onStartDirectChat: (contactId: string) => void;
  onSetCategory: (category: Exclude<LabelCategory, 'Tất cả'> | undefined) => void;
  onEditMessage?: (message: ZaloMessage) => void;
  onDeleteMessage?: (messageId: string) => void;
  onUpdateMessageMetrics?: (messageId: string, patch: MessageMetricsPatch) => void;
  speakingMessageId?: string | null;
  onShowToast: (msg: string) => void;
}

const CATEGORIES: Exclude<LabelCategory, 'Tất cả'>[] = [
  'Công việc',
  'Cộng đồng',
  'Bạn bè',
  'Ưu tiên',
];

export function ChatViewport({
  platformMode = 'zalo',
  conversation,
  contacts,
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
  onUnpinItem,
  onRecallMessage,
  onForwardMessage,
  onVotePoll,
  onOpenPollModal,
  onOpenTodoModal,
  onOpenAddMember,
  onStartCall,
  onOpenLightbox,
  onStartDirectChat,
  onSetCategory,
  onEditMessage,
  onDeleteMessage,
  onUpdateMessageMetrics,
  speakingMessageId = null,
  onShowToast,
}: ChatViewportProps) {
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ZaloMessage | null>(null);
  const [showPinnedList, setShowPinnedList] = useState(false);
  const [showChatSearch, setShowChatSearch] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [searchMatchIdx, setSearchMatchIdx] = useState(0);
  const [activePopover, setActivePopover] = useState<
    'sticker' | 'emoji' | 'contact' | 'quick' | 'category' | null
  >(null);
  const [showFormattingHint, setShowFormattingHint] = useState(false);
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState<string | null>(null);
  const [metricsPopoverMsgId, setMetricsPopoverMsgId] = useState<string | null>(null);
  const activeMetricsMsgId = showMetricsControls ? metricsPopoverMsgId : null;
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const msgRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages.length]);

  useEffect(() => {
    if (speakingMessageId && msgRefs.current[speakingMessageId]) {
      msgRefs.current[speakingMessageId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [speakingMessageId]);

  // Search matches inside active conversation
  const searchMatches = chatSearchQuery.trim()
    ? conversation.messages.filter((m) =>
        (m.text ?? '').toLowerCase().includes(chatSearchQuery.trim().toLowerCase())
      )
    : [];

  const scrollToMatch = (matches: ZaloMessage[], idx: number) => {
    if (matches.length === 0) return;
    const target = matches[(idx + matches.length) % matches.length];
    if (target && msgRefs.current[target.id]) {
      msgRefs.current[target.id]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  // Detect @mention trigger
  const handleDraftChange = (val: string) => {
    setDraft(val);
    const match = val.match(/@([^\s@]*)$/);
    if (match && conversation.members.length > 1) {
      setMentionQuery(match[1].toLowerCase());
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (name: string) => {
    const cleanName = name.replace(' (Bạn)', '');
    const next = draft.replace(/@([^\s@]*)$/, `@${cleanName} `);
    setDraft(next);
    setMentionQuery(null);
    inputRef.current?.focus();
  };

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
    setMentionQuery(null);
    setActivePopover(null);
  };

  const handleQuickThumbsUp = () => {
    onSendMessage({
      kind: 'text',
      text: '👍',
    });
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
    const kb = file.size / 1024;
    const sizeLabel =
      kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
    onSendMessage({
      kind: 'file',
      file: {
        name: file.name,
        size: sizeLabel,
        ext: ext.slice(0, 4),
      },
      text: file.name,
    });
    e.target.value = '';
  };

  const renderMessageText = (text: string) => {
    const parts = text.split(/(@[\p{L}\p{N}_ .-]+?(?=\s|$)|https?:\/\/[^\s]+)/gu);
    return parts.map((part, idx) => {
      if (part.startsWith('http://') || part.startsWith('https://')) {
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0068ff] dark:text-[#38bdf8] underline underline-offset-2 break-all hover:opacity-80"
          >
            {part}
          </a>
        );
      }
      if (part.startsWith('@') && part.length > 1) {
        return (
          <span
            key={idx}
            className="text-[#0068ff] dark:text-[#38bdf8] font-medium"
          >
            {part}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const latestOutgoingId = [...conversation.messages]
    .reverse()
    .find((m) => m.isMe && !m.recalled)?.id;

  const firstPin = conversation.pinnedMessages[0];
  const extraPinCount = Math.max(0, conversation.pinnedMessages.length - 1);

  const mentionCandidates =
    mentionQuery !== null
      ? conversation.members.filter(
          (m) =>
            m.id !== 'me' && m.name.toLowerCase().includes(mentionQuery)
        )
      : [];

  if (platformMode !== 'zalo') {
    return (
      <PlatformFeedViewports
        mode={platformMode}
        conversation={conversation}
        profile={profile}
        showInfoPanel={showInfoPanel}
        showMetricsControls={showMetricsControls}
        showTimestamps={showTimestamps}
        showSenderNames={showSenderNames}
        showReadReceipt={showReadReceipt}
        builderCollapsed={builderCollapsed}
        onExpandBuilder={onExpandBuilder}
        onToggleInfoPanel={onToggleInfoPanel}
        onMobileBack={onMobileBack}
        onSendMessage={onSendMessage}
        onToggleReaction={onToggleReaction}
        onTogglePinMessage={onTogglePinMessage}
        onEditMessage={onEditMessage}
        onDeleteMessage={onDeleteMessage}
        onUpdateMessageMetrics={onUpdateMessageMetrics}
        onVotePoll={onVotePoll}
        onStartCall={onStartCall}
        onOpenLightbox={onOpenLightbox}
        speakingMessageId={speakingMessageId}
      />
    );
  }

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col bg-[#eef0f5] dark:bg-[#0f172a] relative">
      {/* Top Chat Header */}
      <header className="h-[68px] shrink-0 bg-white dark:bg-slate-900 border-b border-[#e5e7eb] dark:border-slate-800 px-4 flex items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onMobileBack}
            aria-label="Quay lại danh sách"
            className="md:hidden w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {builderCollapsed && onExpandBuilder && (
            <button
              type="button"
              onClick={onExpandBuilder}
              title="Mở bảng tạo tin"
              aria-label="Mở bảng tạo tin"
              className="hidden md:flex w-8 h-8 rounded-md items-center justify-center text-[#0068ff] dark:text-[#38bdf8] hover:bg-[#f1f3f6] dark:hover:bg-slate-800 shrink-0"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          <Avatar
            avatarKey={conversation.avatarKey}
            customUrl={conversation.customAvatarUrl}
            name={conversation.name}
            size={46}
            online={
              conversation.type === 'direct' &&
              conversation.members.some((m) => m.id !== 'me' && m.online)
            }
          />

          <div className="min-w-0">
            <h1 className="text-[16.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate leading-tight">
              {conversation.name}
            </h1>

            <div className="flex items-center gap-1.5 text-[12.5px] text-[#475569] dark:text-slate-400 mt-0.5 flex-wrap">
              {conversation.type === 'community' && (
                <>
                  <span>Cộng đồng</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-[#7589a3]" />
                    {conversation.memberCount ?? conversation.members.length} thành viên
                  </span>
                </>
              )}
              {conversation.type === 'group' && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="w-3.5 h-3.5 text-[#7589a3]" />
                  {conversation.memberCount ?? conversation.members.length} thành viên
                </span>
              )}
              {(conversation.type === 'direct' || conversation.type === 'cloud') && (
                <span>{conversation.subtitle || 'Đang hoạt động'}</span>
              )}

              {/* Category Tag Selector */}
              <div className="relative inline-flex items-center">
                <span className="text-[#cbd5e1] dark:text-slate-600 mx-0.5">|</span>
                <button
                  type="button"
                  onClick={() =>
                    setActivePopover(activePopover === 'category' ? null : 'category')
                  }
                  title="Phân loại hội thoại"
                  className="inline-flex items-center gap-1 text-[#7589a3] hover:text-[#0068ff] dark:hover:text-[#38bdf8] transition-colors"
                >
                  <Tag className="w-3.5 h-3.5" />
                  {conversation.category && (
                    <span className="text-[12px] font-medium text-[#0068ff] dark:text-[#38bdf8]">
                      {conversation.category}
                    </span>
                  )}
                </button>

                {activePopover === 'category' && (
                  <div className="absolute left-0 top-6 w-36 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-lg shadow-lg py-1 z-30">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          onSetCategory(
                            conversation.category === cat ? undefined : cat
                          );
                          setActivePopover(null);
                        }}
                        className="w-full flex items-center justify-between px-3 py-1.5 text-[12.5px] text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-700"
                      >
                        <span>{cat}</span>
                        {conversation.category === cat && (
                          <Check className="w-3.5 h-3.5 text-[#0068ff]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {conversation.type === 'direct' && (
            <>
              <button
                type="button"
                onClick={() => onStartCall('audio')}
                title="Gọi thoại"
                aria-label="Gọi thoại"
                className="w-9 h-9 rounded-md flex items-center justify-center text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors"
              >
                <Phone className="w-[18px] h-[18px]" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() => onStartCall('video')}
                title="Gọi video"
                aria-label="Gọi video"
                className="w-9 h-9 rounded-md flex items-center justify-center text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors"
              >
                <Video className="w-[19px] h-[19px]" strokeWidth={1.8} />
              </button>
            </>
          )}

          {(conversation.type === 'community' || conversation.type === 'group') && (
            <button
              type="button"
              onClick={onOpenAddMember}
              title="Thêm thành viên vào nhóm"
              aria-label="Thêm thành viên"
              className="w-9 h-9 rounded-md flex items-center justify-center text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors"
            >
              <UserPlus className="w-[19px] h-[19px]" strokeWidth={1.8} />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowChatSearch((prev) => !prev);
              setChatSearchQuery('');
            }}
            title="Tìm kiếm tin nhắn"
            aria-label="Tìm kiếm tin nhắn"
            className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors ${
              showChatSearch
                ? 'bg-[#e5efff] text-[#0068ff] dark:bg-slate-800 dark:text-[#38bdf8]'
                : 'text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-800'
            }`}
          >
            <Search className="w-[19px] h-[19px]" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={onToggleInfoPanel}
            title="Thông tin hội thoại"
            aria-label="Thông tin hội thoại"
            className={`w-9 h-9 rounded-md flex items-center justify-center transition-colors ${
              showInfoPanel
                ? 'bg-[#e5efff] text-[#0068ff] dark:bg-slate-800 dark:text-[#38bdf8]'
                : 'text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-800'
            }`}
          >
            <PanelRight className="w-[19px] h-[19px]" strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {/* Inline In-Chat Search Bar */}
      {showChatSearch && (
        <div className="bg-white dark:bg-slate-900 border-b border-[#e5e7eb] dark:border-slate-800 px-4 py-2 flex items-center gap-2 z-10">
          <Search className="w-4 h-4 text-[#7589a3] shrink-0" />
          <input
            type="text"
            autoFocus
            value={chatSearchQuery}
            onChange={(e) => {
              const q = e.target.value;
              setChatSearchQuery(q);
              setSearchMatchIdx(0);
              const nextMatches = q.trim()
                ? conversation.messages.filter((m) =>
                    (m.text ?? '').toLowerCase().includes(q.trim().toLowerCase())
                  )
                : [];
              scrollToMatch(nextMatches, 0);
            }}
            placeholder="Nhập từ khóa tìm kiếm trong hội thoại..."
            className="flex-1 text-[13.5px] bg-transparent text-[#081c36] dark:text-slate-100 placeholder:text-[#7589a3] focus:outline-none"
          />
          {chatSearchQuery && (
            <span className="text-[12px] text-[#7589a3] tabular-nums">
              {searchMatches.length > 0
                ? `${(searchMatchIdx % searchMatches.length) + 1}/${searchMatches.length}`
                : '0 kết quả'}
            </span>
          )}
          <button
            type="button"
            disabled={searchMatches.length === 0}
            onClick={() => {
              const next = searchMatches.length
                ? (searchMatchIdx - 1 + searchMatches.length) % searchMatches.length
                : 0;
              setSearchMatchIdx(next);
              scrollToMatch(searchMatches, next);
            }}
            aria-label="Kết quả trước"
            className="p-1 rounded hover:bg-[#f1f3f6] dark:hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={searchMatches.length === 0}
            onClick={() => {
              const next = searchMatches.length
                ? (searchMatchIdx + 1) % searchMatches.length
                : 0;
              setSearchMatchIdx(next);
              scrollToMatch(searchMatches, next);
            }}
            aria-label="Kết quả tiếp"
            className="p-1 rounded hover:bg-[#f1f3f6] dark:hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowChatSearch(false);
              setChatSearchQuery('');
            }}
            aria-label="Đóng tìm kiếm"
            className="px-2 py-1 text-[12.5px] font-medium text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 rounded"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Pinned Message Banner (Zalo-style) */}
      {firstPin && (
        <div className="bg-white dark:bg-slate-900 border-b border-[#e5e7eb] dark:border-slate-800 relative z-10">
          <div className="px-4 py-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (firstPin.messageId && msgRefs.current[firstPin.messageId]) {
                  msgRefs.current[firstPin.messageId]?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                  });
                } else {
                  setShowPinnedList((p) => !p);
                }
              }}
              className="flex items-center gap-3 min-w-0 text-left flex-1 group"
            >
              <div className="w-8 h-8 rounded-full bg-[#e5efff] dark:bg-sky-950/60 flex items-center justify-center text-[#0068ff] dark:text-[#38bdf8] shrink-0">
                <MessageSquareQuote className="w-4 h-4" />
              </div>

              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100 leading-tight">
                  Tin nhắn
                </div>
                <div className="text-[12.5px] text-[#475569] dark:text-slate-300 truncate mt-0.5 flex items-center gap-1.5">
                  <span className="font-medium text-[#081c36] dark:text-slate-200 shrink-0">
                    {firstPin.senderName}:
                  </span>
                  {firstPin.hasImageThumb && (
                    <ImageIcon className="w-3.5 h-3.5 text-[#0068ff] shrink-0 inline" />
                  )}
                  <span className="truncate">{firstPin.preview}</span>
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {extraPinCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPinnedList((p) => !p)}
                  className="px-2.5 py-1 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f3f5f8] dark:hover:bg-slate-700 text-[12px] font-medium text-[#081c36] dark:text-slate-200 flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <span>+{extraPinCount} ghim</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showPinnedList ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowPinnedList((p) => !p)}
                aria-label="Quản lý tin nhắn ghim"
                className="w-7 h-7 rounded-md flex items-center justify-center text-[#7589a3] hover:bg-[#f1f3f6] dark:hover:bg-slate-800"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showPinnedList && (
            <div className="border-t border-[#e5e7eb] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-950/60 px-4 py-2 space-y-2 max-h-56 overflow-y-auto">
              <div className="flex items-center justify-between text-[12px] font-semibold text-[#475569] dark:text-slate-300">
                <span>Danh sách ghim ({conversation.pinnedMessages.length})</span>
                <button
                  type="button"
                  onClick={() => setShowPinnedList(false)}
                  className="text-[#0068ff] hover:underline"
                >
                  Thu gọn
                </button>
              </div>
              {conversation.pinnedMessages.map((pin) => (
                <div
                  key={pin.id}
                  className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-[#e5e7eb] dark:border-slate-800 rounded-md px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[#081c36] dark:text-slate-200">
                      {pin.senderName} ·{' '}
                      <span className="font-normal text-[#7589a3] tabular-nums">
                        {pin.timestamp}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#475569] dark:text-slate-300 truncate">
                      {pin.preview}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnpinItem(pin.id)}
                    title="Bỏ ghim"
                    className="p-1.5 rounded text-[#7589a3] hover:text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
                  >
                    <PinOff className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Message Feed */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5"
        style={{
          backgroundColor: conversation.chatBackgroundImage
            ? undefined
            : conversation.chatBackground || undefined,
          backgroundImage: conversation.chatBackgroundImage
            ? `url(${conversation.chatBackgroundImage})`
            : undefined,
          backgroundSize: conversation.chatBackgroundImage ? 'cover' : undefined,
          backgroundPosition: conversation.chatBackgroundImage
            ? 'center'
            : undefined,
        }}
      >
        {conversation.messages.map((msg, index) => {
          if (msg.kind === 'system') {
            return (
              <div
                key={msg.id}
                className="group flex items-center justify-center gap-1.5 my-3"
              >
                <span className="px-3 py-1 rounded-full bg-white/85 dark:bg-slate-800/85 backdrop-blur-xs border border-black/5 dark:border-white/10 text-[12px] text-[#475569] dark:text-slate-300 shadow-2xs">
                  {msg.text}
                </span>
                {onDeleteMessage && (
                  <button
                    type="button"
                    onClick={() => onDeleteMessage(msg.id)}
                    title="Xóa thông báo"
                    aria-label="Xóa thông báo"
                    className="opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 rounded-full bg-white/90 dark:bg-slate-800 text-[#7589a3] hover:text-[#dc2626] flex items-center justify-center shadow-xs"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          }

          const prevMsg = conversation.messages[index - 1];
          const nextMsg = conversation.messages[index + 1];

          const isSameSenderAsPrev =
            prevMsg &&
            prevMsg.kind !== 'system' &&
            msg.isMe === prevMsg.isMe &&
            prevMsg.senderId === msg.senderId &&
            prevMsg.senderName === msg.senderName &&
            prevMsg.senderAvatar === msg.senderAvatar &&
            prevMsg.customAvatarUrl === msg.customAvatarUrl;

          const isSameSenderAsNext =
            nextMsg &&
            nextMsg.kind !== 'system' &&
            msg.isMe === nextMsg.isMe &&
            nextMsg.senderId === msg.senderId &&
            nextMsg.senderName === msg.senderName &&
            nextMsg.senderAvatar === msg.senderAvatar &&
            nextMsg.customAvatarUrl === msg.customAvatarUrl;

          const isFirstInGroup = !isSameSenderAsPrev;
          const isLastInGroup = !isSameSenderAsNext;

          const hasReactions = msg.reactions.length > 0;
          const cleanCaption = sanitizeImageCaption(msg.imageCaption);
          const isHighlighted =
            chatSearchQuery.trim().length > 0 &&
            (msg.text ?? '')
              .toLowerCase()
              .includes(chatSearchQuery.trim().toLowerCase());

          return (
            <div
              key={msg.id}
              ref={(el) => {
                msgRefs.current[msg.id] = el;
              }}
              className={`group flex flex-col ${
                msg.isMe ? 'items-end' : 'items-start'
              } ${isFirstInGroup ? 'mt-3' : 'mt-1'} ${
                hasReactions ? 'mb-3.5' : ''
              }`}
            >
              <div
                className={`flex items-start gap-2.5 max-w-[85%] md:max-w-[72%] ${
                  msg.isMe ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Avatar column for incoming messages */}
                {!msg.isMe && (
                  <div className="w-10 shrink-0 flex justify-center">
                    {isFirstInGroup ? (
                      <Avatar
                        avatarKey={msg.senderAvatar}
                        customUrl={msg.customAvatarUrl}
                        name={msg.senderName}
                        size={40}
                      />
                    ) : null}
                  </div>
                )}

                {/* Bubble + Hover Toolbar wrapper */}
                <div className="relative flex items-end gap-1.5">
                  {/* Hover Actions (left of outgoing bubble) */}
                  {msg.isMe && !msg.recalled && (
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 self-center bg-white/95 dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-md px-1 py-0.5 shadow-xs">
                      {showMetricsControls && onUpdateMessageMetrics && (
                        <button
                          type="button"
                          onClick={() =>
                            setMetricsPopoverMsgId(
                              metricsPopoverMsgId === msg.id ? null : msg.id
                            )
                          }
                          title="Đặt số cảm xúc, tim, comment, đăng lại"
                          className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onEditMessage && (
                        <button
                          type="button"
                          onClick={() => onEditMessage(msg)}
                          title="Chỉnh sửa tin nhắn"
                          className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        title="Trả lời"
                        className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePinMessage(msg)}
                        title="Ghim tin nhắn"
                        className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRecallMessage(msg.id)}
                        title="Thu hồi tin nhắn"
                        className="p-1 text-[#7589a3] hover:text-[#dc2626]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id)}
                          title="Xóa tin nhắn"
                          className="p-1 text-[#7589a3] hover:text-[#dc2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Main Message Bubble */}
                  <div
                    className={`relative rounded-lg px-3 py-2 text-[14.5px] leading-[1.45] transition-shadow ${
                      msg.kind === 'sticker'
                        ? 'bg-transparent p-1 shadow-none border-none'
                        : msg.isMe
                        ? 'bg-[#e5efff] dark:bg-[#1e3a5f] text-[#081c36] dark:text-slate-100 border border-[#c7ddff] dark:border-blue-800/60 shadow-[0_1px_1px_rgba(0,0,0,0.04)]'
                        : 'bg-white dark:bg-slate-800 text-[#081c36] dark:text-slate-100 border border-black/[0.06] dark:border-slate-700 shadow-[0_1px_1px_rgba(0,0,0,0.05)]'
                    } ${
                      msg.id === speakingMessageId
                        ? 'ring-2 ring-[#0068ff] dark:ring-[#38bdf8] shadow-[0_0_0_4px_rgba(0,104,255,0.12)]'
                        : isHighlighted
                        ? 'ring-2 ring-[#f59e0b]'
                        : ''
                    }`}
                  >
                    {msg.id === speakingMessageId && (
                      <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#0068ff]/12 dark:bg-sky-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-[#0068ff] dark:text-[#38bdf8]">
                        <Volume2 className="w-3 h-3 animate-pulse" />
                        <span>Đang đọc</span>
                      </div>
                    )}
                    {/* Sender Name + Badge + Verified inside first incoming group bubble */}
                    {showSenderNames &&
                      !msg.isMe &&
                      isFirstInGroup &&
                      conversation.type !== 'direct' &&
                      msg.kind !== 'sticker' && (
                        <div className="text-[12.5px] font-medium text-[#7589a3] dark:text-slate-400 mb-0.5 leading-snug flex items-center gap-1.5 flex-wrap">
                          <span>{msg.senderName}</span>
                          {msg.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#0068ff] shrink-0" />
                          )}
                          {msg.senderBadge && (
                            <span className="px-1.5 py-0.2 rounded bg-[#0068ff]/10 text-[#0068ff] dark:bg-sky-900/60 dark:text-[#38bdf8] text-[10.5px] font-semibold leading-tight">
                              {msg.senderBadge}
                            </span>
                          )}
                        </div>
                      )}

                    {/* Optional Badge/Verified on outgoing bubble */}
                    {msg.isMe &&
                      isFirstInGroup &&
                      msg.kind !== 'sticker' &&
                      (msg.senderBadge || msg.verified) && (
                        <div className="mb-0.5 flex items-center justify-end gap-1.5 flex-wrap">
                          {msg.senderBadge && (
                            <span className="px-1.5 py-0.2 rounded bg-[#0068ff]/15 text-[#0068ff] dark:bg-sky-900/60 dark:text-[#38bdf8] text-[10.5px] font-semibold leading-tight">
                              {msg.senderBadge}
                            </span>
                          )}
                          {msg.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#0068ff] shrink-0" />
                          )}
                        </div>
                      )}

                    {/* Reply Quote Preview */}
                    {msg.replyTo && !msg.recalled && (
                      <div className="mb-1.5 px-2.5 py-1.5 rounded bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/10 text-[12px]">
                        <div className="font-semibold text-[#081c36] dark:text-slate-200">
                          {msg.replyTo.senderName}
                        </div>
                        <div className="text-[#475569] dark:text-slate-400 truncate max-w-[240px]">
                          {msg.replyTo.snippet}
                        </div>
                      </div>
                    )}

                    {/* Recalled state */}
                    {msg.recalled ? (
                      <span className="italic text-[#7589a3] text-[13.5px]">
                        Tin nhắn đã được thu hồi
                      </span>
                    ) : msg.kind === 'text' ? (
                      <div className="whitespace-pre-wrap break-words">
                        {renderMessageText(msg.text || '')}
                      </div>
                    ) : msg.kind === 'image' && msg.imageUrl ? (
                      <div className="space-y-1.5">
                        {msg.text && (
                          <div className="whitespace-pre-wrap break-words">
                            {renderMessageText(msg.text)}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onOpenLightbox(msg.imageUrl!, cleanCaption)
                          }
                          className="block rounded-md overflow-hidden border border-black/10 dark:border-white/10"
                        >
                          <Image
                            src={msg.imageUrl}
                            alt={cleanCaption || 'Ảnh đã gửi'}
                            width={280}
                            height={260}
                            referrerPolicy="no-referrer"
                            className="max-w-[280px] max-h-[260px] w-auto h-auto object-cover hover:opacity-95 transition-opacity"
                          />
                        </button>
                        {cleanCaption && (
                          <div className="text-[12px] text-[#475569] dark:text-slate-300">
                            {cleanCaption}
                          </div>
                        )}
                      </div>
                    ) : msg.kind === 'file' && msg.file ? (
                      <div className="flex items-center gap-3 min-w-[220px] py-0.5">
                        <div className="w-10 h-10 rounded-lg bg-[#0068ff]/10 dark:bg-sky-900/40 text-[#0068ff] dark:text-[#38bdf8] flex items-center justify-center font-mono text-[11px] font-semibold shrink-0">
                          {msg.file.ext}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-medium truncate">
                            {msg.file.name}
                          </div>
                          <div className="text-[11.5px] text-[#7589a3] tabular-nums">
                            {msg.file.size}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onShowToast(`Đang tải xuống ${msg.file?.name}...`)
                          }
                          title="Tải xuống"
                          className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-[#475569] dark:text-slate-300"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    ) : msg.kind === 'sticker' ? (
                      (() => {
                        const stk = ZALO_STICKERS.find(
                          (s) => s.id === msg.stickerId
                        );
                        return (
                          <div
                            className={`rounded-xl px-4 py-3 flex flex-col items-center justify-center border border-black/5 dark:border-white/10 ${
                              stk?.accentBg || 'bg-white dark:bg-slate-800'
                            }`}
                          >
                            <span className="text-5xl leading-none">
                              {stk?.emoji || '👌'}
                            </span>
                            <span className="mt-1.5 text-[11.5px] font-bold tracking-wide text-[#081c36] dark:text-slate-100">
                              {stk?.caption || 'STICKER'}
                            </span>
                          </div>
                        );
                      })()
                    ) : msg.kind === 'contact' && msg.contactCard ? (
                      <div className="min-w-[230px] rounded-md border border-[#e5e7eb] dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                        <div className="p-3 flex items-center gap-2.5">
                          <Avatar
                            avatarKey={msg.contactCard.avatarKey}
                            name={msg.contactCard.name}
                            size={40}
                          />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#081c36] dark:text-slate-100 truncate">
                              {msg.contactCard.name}
                            </div>
                            <div className="text-[12px] text-[#7589a3] tabular-nums">
                              {msg.contactCard.phone}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onStartDirectChat(msg.contactCard!.userId)
                          }
                          className="w-full py-1.5 border-t border-[#e5e7eb] dark:border-slate-700 text-[12.5px] font-medium text-[#0068ff] dark:text-[#38bdf8] hover:bg-[#f8fafc] dark:hover:bg-slate-800 transition-colors"
                        >
                          Nhắn tin
                        </button>
                      </div>
                    ) : msg.kind === 'poll' && msg.poll ? (
                      <div className="min-w-[260px] max-w-[320px] space-y-2.5 py-0.5">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0068ff] dark:text-[#38bdf8]">
                          <BarChart2 className="w-3.5 h-3.5" />
                          <span>Bình chọn nhóm</span>
                        </div>
                        <div className="text-[14px] font-semibold text-[#081c36] dark:text-slate-100">
                          {msg.poll.question}
                        </div>
                        <div className="space-y-1.5">
                          {msg.poll.options.map((opt) => {
                            const pct =
                              msg.poll!.totalVotes > 0
                                ? Math.round(
                                    (opt.votes / msg.poll!.totalVotes) * 100
                                  )
                                : 0;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onVotePoll(msg.id, opt.id)}
                                className={`w-full relative overflow-hidden rounded-md border text-left px-3 py-2 transition-colors ${
                                  opt.votedByMe
                                    ? 'border-[#0068ff] bg-[#e5efff]/60 dark:bg-sky-950/60'
                                    : 'border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-900/60 hover:bg-[#f1f5f9] dark:hover:bg-slate-800'
                                }`}
                              >
                                <div
                                  className="absolute inset-y-0 left-0 bg-[#0068ff]/12 dark:bg-[#38bdf8]/15 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                                <div className="relative flex items-center justify-between gap-2 text-[13px]">
                                  <span className="font-medium truncate">
                                    {opt.text}
                                  </span>
                                  <span className="text-[12px] font-semibold tabular-nums text-[#475569] dark:text-slate-300 shrink-0">
                                    {opt.votes}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        <div className="text-[11.5px] text-[#7589a3] tabular-nums">
                          {msg.poll.totalVotes} lượt bình chọn · Nhấn để chọn
                        </div>
                      </div>
                    ) : null}

                    {/* Timestamp inside bubble (matches Zalo screenshot) */}
                    {showTimestamps &&
                      (isLastInGroup || hasReactions || msg.kind === 'poll') &&
                      !msg.recalled &&
                      msg.kind !== 'sticker' && (
                        <div className="mt-1 text-[11px] text-[#7589a3] dark:text-slate-400 tabular-nums select-none">
                          {msg.timestamp}
                        </div>
                      )}

                    {/* Optional Comment / Repost count badges on bubble */}
                    {!msg.recalled &&
                      ((msg.commentCount ?? 0) > 0 || (msg.repostCount ?? 0) > 0) && (
                        <div className="mt-1 flex items-center gap-2 text-[11.5px] text-[#0068ff] dark:text-[#38bdf8] tabular-nums">
                          {(msg.commentCount ?? 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!showMetricsControls) return;
                                setMetricsPopoverMsgId(
                                  metricsPopoverMsgId === msg.id ? null : msg.id
                                );
                              }}
                              className={showMetricsControls ? 'hover:underline' : 'cursor-default'}
                            >
                              {msg.commentCount} bình luận
                            </button>
                          )}
                          {(msg.repostCount ?? 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!showMetricsControls) return;
                                setMetricsPopoverMsgId(
                                  metricsPopoverMsgId === msg.id ? null : msg.id
                                );
                              }}
                              className={showMetricsControls ? 'hover:underline' : 'cursor-default'}
                            >
                              {msg.repostCount} đăng lại
                            </button>
                          )}
                        </div>
                      )}

                    {/* Reactions floating badge on bottom-right corner */}
                    {!msg.recalled && (
                      <div
                        className={`absolute -bottom-3 right-2 flex items-center gap-1 z-10 ${
                          hasReactions || activeMetricsMsgId === msg.id
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100 transition-opacity'
                        }`}
                      >
                        {msg.reactions.map((r) => (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => onToggleReaction(msg.id, r.key)}
                            className={`h-5 px-1.5 rounded-full bg-white dark:bg-slate-800 border text-[11.5px] flex items-center gap-1 shadow-xs tabular-nums transition-colors ${
                              r.userReacted
                                ? 'border-[#0068ff] text-[#0068ff]'
                                : 'border-[#d8dee6] dark:border-slate-700 text-[#475569] dark:text-slate-300'
                            }`}
                          >
                            <span>{REACTION_META[r.key].emoji}</span>
                            <span className="font-medium">{r.count}</span>
                          </button>
                        ))}

                        {/* Direct inline count editor trigger */}
                        {showMetricsControls && onUpdateMessageMetrics && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setMetricsPopoverMsgId(
                                  metricsPopoverMsgId === msg.id ? null : msg.id
                                )
                              }
                              title="Đặt số cảm xúc, comment, đăng lại"
                              aria-label="Đặt số cảm xúc, comment, đăng lại"
                              className="h-5 px-1.5 rounded-full bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-700 shadow-xs flex items-center justify-center text-[10.5px] font-medium text-[#7589a3] hover:text-[#0068ff]"
                            >
                              <SlidersHorizontal className="w-2.5 h-2.5" />
                            </button>

                            {activeMetricsMsgId === msg.id && (
                              <InlineMetricsPopover
                                message={msg}
                                align={msg.isMe ? 'right' : 'left'}
                                placement={index < 2 ? 'bottom' : 'top'}
                                onUpdateMetrics={onUpdateMessageMetrics}
                                onClose={() => setMetricsPopoverMsgId(null)}
                              />
                            )}
                          </div>
                        )}

                        {/* Quick Thumbs-up & Reaction picker trigger */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setReactionPickerMsgId(
                                reactionPickerMsgId === msg.id ? null : msg.id
                              )
                            }
                            onDoubleClick={() => onToggleReaction(msg.id, 'like')}
                            title="Thả cảm xúc"
                            aria-label="Thả cảm xúc"
                            className="w-5 h-5 rounded-full bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-700 shadow-xs flex items-center justify-center text-[#7589a3] hover:text-[#0068ff]"
                          >
                            <ThumbsUp className="w-3 h-3" />
                          </button>

                          {reactionPickerMsgId === msg.id && (
                            <div className="absolute bottom-6 right-0 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-full px-2 py-1 shadow-lg flex items-center gap-1 z-30">
                              {(Object.keys(REACTION_META) as ReactionKey[]).map(
                                (rKey) => (
                                  <button
                                    key={rKey}
                                    type="button"
                                    title={REACTION_META[rKey].label}
                                    onClick={() => {
                                      onToggleReaction(msg.id, rKey);
                                      setReactionPickerMsgId(null);
                                    }}
                                    className="w-7 h-7 rounded-full hover:bg-[#f1f3f6] dark:hover:bg-slate-700 hover:scale-110 transition-transform flex items-center justify-center text-base"
                                  >
                                    {REACTION_META[rKey].emoji}
                                  </button>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Hover Actions (right of incoming bubble) */}
                  {!msg.isMe && !msg.recalled && (
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 self-center bg-white/95 dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-md px-1 py-0.5 shadow-xs">
                      {showMetricsControls && onUpdateMessageMetrics && (
                        <button
                          type="button"
                          onClick={() =>
                            setMetricsPopoverMsgId(
                              metricsPopoverMsgId === msg.id ? null : msg.id
                            )
                          }
                          title="Đặt số cảm xúc, tim, comment, đăng lại"
                          className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onEditMessage && (
                        <button
                          type="button"
                          onClick={() => onEditMessage(msg)}
                          title="Chỉnh sửa tin nhắn"
                          className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        title="Trả lời"
                        className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                      >
                        <Reply className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePinMessage(msg)}
                        title="Ghim tin nhắn"
                        className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      {msg.text && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(msg.text || '');
                            onShowToast('Đã sao chép tin nhắn');
                          }}
                          title="Sao chép"
                          className="p-1 text-[#7589a3] hover:text-[#0068ff]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id)}
                          title="Xóa tin nhắn"
                          className="p-1 text-[#7589a3] hover:text-[#dc2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Delivery Status Badge under latest outgoing message */}
              {showReadReceipt &&
                msg.isMe &&
                msg.id === latestOutgoingId &&
                !msg.recalled && (
                  <div className="mt-1.5 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#9aa5b5]/85 dark:bg-slate-700 text-white text-[11px] font-medium select-none">
                    {msg.status === 'seen' ? (
                      <>
                        <CheckCheck className="w-3 h-3" />
                        <span>Đã xem</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Đã gửi</span>
                      </>
                    )}
                  </div>
                )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Composer Section */}
      <footer className="bg-white dark:bg-slate-900 border-t border-[#e5e7eb] dark:border-slate-800 relative z-20">
        {/* Reply Preview Strip */}
        {replyTo && (
          <div className="px-4 py-2 bg-[#f8fafc] dark:bg-slate-800/80 border-b border-[#e5e7eb] dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[12px] font-semibold text-[#081c36] dark:text-slate-200 flex items-center gap-1.5">
                <Reply className="w-3.5 h-3.5 text-[#0068ff]" />
                <span>Trả lời {replyTo.senderName}</span>
              </div>
              <div className="text-[12px] text-[#7589a3] truncate">
                {replyTo.text || `[${replyTo.kind}]`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label="Hủy trả lời"
              className="p-1 rounded text-[#7589a3] hover:text-[#081c36] dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* @Mention Autocomplete Dropdown */}
        {mentionCandidates.length > 0 && (
          <div className="absolute bottom-full left-4 mb-1 w-64 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-lg shadow-lg py-1 max-h-48 overflow-y-auto z-30">
            {mentionCandidates.map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => insertMention(member.name)}
                className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-[#f1f3f6] dark:hover:bg-slate-700"
              >
                <Avatar
                  avatarKey={member.avatarKey}
                  customUrl={member.customAvatarUrl}
                  name={member.name}
                  size={28}
                />
                <span className="text-[13px] font-medium text-[#081c36] dark:text-slate-100 truncate">
                  {member.name}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Popover Panels above Toolbar */}
        {activePopover === 'sticker' && (
          <div className="absolute bottom-full left-3 mb-2 w-72 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-xl shadow-xl p-3 z-30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100">
                Sticker Zalo
              </span>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                className="text-[#7589a3] hover:text-[#081c36]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {ZALO_STICKERS.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => {
                    onSendMessage({ kind: 'sticker', stickerId: stk.id });
                    setActivePopover(null);
                  }}
                  className={`rounded-lg p-2 flex flex-col items-center gap-1 hover:scale-105 transition-transform ${stk.accentBg}`}
                >
                  <span className="text-2xl">{stk.emoji}</span>
                  <span className="text-[10px] font-semibold text-[#475569] dark:text-slate-200 truncate w-full text-center">
                    {stk.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activePopover === 'emoji' && (
          <div className="absolute bottom-full right-3 mb-2 w-64 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-xl shadow-xl p-3 z-30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-semibold text-[#081c36] dark:text-slate-100">
                Biểu tượng cảm xúc
              </span>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                className="text-[#7589a3] hover:text-[#081c36]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setDraft((d) => d + em);
                    inputRef.current?.focus();
                  }}
                  className="h-8 rounded hover:bg-[#f1f3f6] dark:hover:bg-slate-700 text-lg flex items-center justify-center"
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
        )}

        {activePopover === 'contact' && (
          <div className="absolute bottom-full left-16 mb-2 w-64 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-xl shadow-xl p-2 z-30">
            <div className="px-2 py-1.5 flex items-center justify-between border-b border-[#e5e7eb] dark:border-slate-700">
              <span className="text-[12.5px] font-semibold text-[#081c36] dark:text-slate-100">
                Gửi danh thiếp
              </span>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                className="text-[#7589a3]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto py-1">
              {contacts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSendMessage({
                      kind: 'contact',
                      contactCard: {
                        userId: c.id,
                        name: c.name,
                        phone: c.phone,
                        avatarKey: c.avatarKey,
                      },
                    });
                    setActivePopover(null);
                  }}
                  className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[#f1f3f6] dark:hover:bg-slate-700 text-left"
                >
                  <Avatar avatarKey={c.avatarKey} name={c.name} size={30} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium truncate">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-[#7589a3] tabular-nums">
                      {c.phone}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activePopover === 'quick' && (
          <div className="absolute bottom-full left-44 mb-2 w-64 bg-white dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 rounded-xl shadow-xl p-2 z-30">
            <div className="px-2 py-1.5 flex items-center justify-between border-b border-[#e5e7eb] dark:border-slate-700">
              <span className="text-[12.5px] font-semibold">Tin nhắn nhanh</span>
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                className="text-[#7589a3]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="py-1 space-y-0.5">
              {QUICK_REPLIES.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => {
                    setDraft(qr);
                    setActivePopover(null);
                    inputRef.current?.focus();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded text-[12.5px] text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-700 truncate"
                >
                  {qr}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer Top Icon Toolbar (matching Zalo screenshot) */}
        <div className="px-3 py-1.5 border-b border-[#f0f2f5] dark:border-slate-800 flex items-center gap-1 overflow-x-auto">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() =>
              setActivePopover(activePopover === 'sticker' ? null : 'sticker')
            }
            title="Gửi Sticker"
            aria-label="Gửi Sticker"
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              activePopover === 'sticker'
                ? 'bg-[#e5efff] text-[#0068ff]'
                : 'text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800'
            }`}
          >
            <SmilePlus className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            title="Gửi hình ảnh"
            aria-label="Gửi hình ảnh"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <ImageIcon className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Đính kèm File"
            aria-label="Đính kèm File"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <Paperclip className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() =>
              setActivePopover(activePopover === 'contact' ? null : 'contact')
            }
            title="Gửi danh thiếp"
            aria-label="Gửi danh thiếp"
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              activePopover === 'contact'
                ? 'bg-[#e5efff] text-[#0068ff]'
                : 'text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800'
            }`}
          >
            <Contact2 className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => {
              setDraft((d) => (d ? `${d}\n\`\`\`ts\n\n\`\`\`` : '```ts\nconsole.log("Chợ Dev");\n```'));
              inputRef.current?.focus();
            }}
            title="Chèn đoạn mã / Ghi chú nhanh"
            aria-label="Chèn đoạn mã"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <Code2 className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => setShowFormattingHint((prev) => !prev)}
            title="Định dạng văn bản"
            aria-label="Định dạng văn bản"
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              showFormattingHint
                ? 'bg-[#e5efff] text-[#0068ff]'
                : 'text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800'
            }`}
          >
            <Type className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() =>
              setActivePopover(activePopover === 'quick' ? null : 'quick')
            }
            title="Tin nhắn nhanh"
            aria-label="Tin nhắn nhanh"
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors shrink-0 ${
              activePopover === 'quick'
                ? 'bg-[#e5efff] text-[#0068ff]'
                : 'text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquareQuote className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={onOpenPollModal}
            title="Tạo bình chọn"
            aria-label="Tạo bình chọn"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <BarChart2 className="w-[19px] h-[19px]" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={onOpenTodoModal}
            title="Giao việc (To-Do)"
            aria-label="Giao việc"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <FileText className="w-[18px] h-[18px]" strokeWidth={1.7} />
          </button>
        </div>

        {showFormattingHint && (
          <div className="px-4 py-1.5 bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#f0f2f5] dark:border-slate-800 text-[12px] text-[#7589a3] flex items-center justify-between">
            <span>
              Mẹo: Gõ <strong className="text-[#081c36] dark:text-slate-200">@</strong> để nhắc tên thành viên, hoặc nhấn <strong className="text-[#081c36] dark:text-slate-200">Shift + Enter</strong> để xuống dòng.
            </span>
            <button
              type="button"
              onClick={() => setShowFormattingHint(false)}
              className="text-[#0068ff] hover:underline"
            >
              Ẩn
            </button>
          </div>
        )}

        {/* Composer Textarea & Send / Quick Like */}
        <div className="px-4 py-2.5 flex items-center gap-3">
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendText();
              }
            }}
            placeholder={`Nhập @, tin nhắn tới ${conversation.name}`}
            aria-label={`Nhập tin nhắn tới ${conversation.name}`}
            className="flex-1 resize-none bg-transparent text-[14.5px] text-[#081c36] dark:text-slate-100 placeholder:text-[#7589a3] focus:outline-none max-h-28 py-1"
          />

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActivePopover(activePopover === 'emoji' ? null : 'emoji')
              }
              title="Chèn emoji"
              aria-label="Chèn emoji"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                activePopover === 'emoji'
                  ? 'bg-[#e5efff] text-[#0068ff]'
                  : 'text-[#7589a3] hover:text-[#081c36] dark:hover:text-slate-200'
              }`}
            >
              <Smile className="w-[21px] h-[21px]" strokeWidth={1.7} />
            </button>

            {draft.trim().length > 0 ? (
              <button
                type="button"
                onClick={handleSendText}
                title="Gửi tin nhắn"
                aria-label="Gửi tin nhắn"
                className="w-8 h-8 rounded-md flex items-center justify-center text-[#0068ff] dark:text-[#38bdf8] hover:bg-[#e5efff] dark:hover:bg-slate-800 transition-colors"
              >
                <SendHorizontal className="w-[21px] h-[21px]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleQuickThumbsUp}
                title="Gửi nhanh biểu tượng Thích"
                aria-label="Gửi nhanh biểu tượng Thích"
                className="w-8 h-8 rounded-md flex items-center justify-center text-[#f59e0b] hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
              >
                <ThumbsUp
                  className="w-[21px] h-[21px]"
                  fill="#f59e0b"
                  stroke="#d97706"
                  strokeWidth={1.5}
                />
              </button>
            )}
          </div>
        </div>
      </footer>
    </main>
  );
}
