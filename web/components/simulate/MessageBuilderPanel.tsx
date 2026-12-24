'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import {
  BadgeCheck,
  Clock,
  Disc,
  Download,
  Eye,
  EyeOff,
  FileAudio,
  FileText,
  ImagePlus,
  MessageSquarePlus,
  Minus,
  Moon,
  PanelLeftClose,
  Pause,
  Play,
  Plus,
  Reply,
  SlidersHorizontal,
  Smile,
  Square,
  Sun,
  Upload,
  User,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  triggerBrowserDownload,
  type ExportProgress,
  type ExportResult,
  type VideoAspectRatio,
} from '@/lib/simulate/chat-export';
import {
  REACTION_META,
  sanitizeImageCaption,
  ZALO_STICKERS,
} from '@/lib/simulate/zalo-assets';
import type {
  AvatarKey,
  Conversation,
  ConversationType,
  FileAttachment,
  GroupMember,
  PlatformMode,
  ReactionKey,
  ReactionSummary,
  ReplyQuote,
  ZaloMessage,
  ZaloSettings,
  ZaloUserProfile,
} from '@/lib/simulate/zalo-types';
import type { VieNeuEngineProgress } from '@/lib/simulate/vieneu-browser-engine';
import { Avatar } from './Avatar';
import {
  GroupAndEventsTab,
  type GroupSystemEventPayload,
} from './GroupAndEventsTab';
import { RecordAndVoiceTab } from './RecordAndVoiceTab';
import { normalizeRecordDelay } from '@/lib/simulate/zalo-types';
import { RoomSettingsTab } from './RoomSettingsTab';

export interface MessageUploadDraft {
  editingMessageId?: string;
  isMe: boolean;
  senderName: string;
  senderAvatar: AvatarKey;
  customAvatarUrl?: string;
  senderBadge?: string;
  verified?: boolean;
  kind?: 'text' | 'image' | 'file' | 'sticker';
  text: string;
  imageUrl?: string;
  imageCaption?: string;
  file?: FileAttachment;
  stickerId?: string;
  replyTo?: ReplyQuote;
  timestamp: string;
  status: 'sent' | 'seen';
  reactionCounts: Record<ReactionKey, number>;
  commentCount: number;
  repostCount: number;
  shareCount: number;
}

interface MessageBuilderPanelProps {
  conversations: Conversation[];
  conversation: Conversation;
  profile: ZaloUserProfile;
  settings: ZaloSettings;
  platformMode: PlatformMode;
  onChangePlatformMode: (mode: PlatformMode) => void;
  editingMessage: ZaloMessage | null;
  darkMode: boolean;
  showMetricsControls: boolean;
  onCancelEdit: () => void;
  onSubmitMessage: (draft: MessageUploadDraft) => void;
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
  onAddPinnedItem: (senderName: string, preview: string) => void;
  onRemovePinnedItem: (pinId: string) => void;
  onToggleDarkMode: (next: boolean) => void;
  onToggleMetricsControls: () => void;
  onCollapsePanel?: () => void;
  onClearAllMessages: () => void;
  onResetDemo: () => void;
  playbackMode: 'idle' | 'recording' | 'speaking';
  playbackPaused: boolean;
  playbackProgress: { current: number; total: number } | null;
  testingVoiceId: string | null;
  vieneuStatus: VieNeuEngineProgress;
  onStartRecord: () => void;
  onStartVieNeuFromBeginning: () => void;
  onTogglePausePlayback: () => void;
  onStopPlayback: () => void;
  onTestVoice: (voiceId: string, sampleName?: string) => void;
  onPreloadVieNeu: () => void;
  onClearVieNeuCache: () => void;
  exportState: ExportProgress | null;
  exportResult: ExportResult | null;
  videoAspectRatio: VideoAspectRatio;
  onChangeVideoAspectRatio: (ratio: VideoAspectRatio) => void;
  onExportCombinedAudio: () => void;
  onExportFullVideo: () => void;
  onCancelExport: () => void;
  onClearExportResult: () => void;
}

const PRESET_SENDERS: {
  name: string;
  avatarKey: AvatarKey;
  label: string;
  role?: string;
}[] = [
  {
    name: 'Nguyen Duc Thanh Phong',
    avatarKey: 'duck_meme',
    label: 'Thanh Phong',
  },
  { name: 'Pham Huỳnh Quang', avatarKey: 'cat_meme', label: 'Huỳnh Quang' },
  { name: 'Minh Tuấn', avatarKey: 'minh_tuan', label: 'Minh Tuấn' },
  { name: 'Ngọc Linh', avatarKey: 'ngoc_linh', label: 'Ngọc Linh', role: 'Phó nhóm' },
  {
    name: 'Đức - Qtv Chợ Dev',
    avatarKey: 'duc_qtv',
    label: 'Đức Qtv',
    role: 'Trưởng nhóm',
  },
];

const PRESET_AVATARS: { key: AvatarKey; label: string }[] = [
  { key: 'duck_meme', label: 'Vịt' },
  { key: 'cat_meme', label: 'Mèo' },
  { key: 'minh_tuan', label: 'Nam' },
  { key: 'ngoc_linh', label: 'Nữ' },
  { key: 'duc_qtv', label: 'Chữ' },
  { key: 'khanh_vy', label: 'Vy' },
];

const BADGE_PRESETS = ['Trưởng nhóm', 'Phó nhóm', 'QTV', 'MOD'];

const EMPTY_COUNTS: Record<ReactionKey, number> = {
  like: 0,
  love: 0,
  haha: 0,
  wow: 0,
  sad: 0,
  angry: 0,
};

function currentTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

function countsFromMessage(msg: ZaloMessage | null): Record<ReactionKey, number> {
  if (!msg) return { ...EMPTY_COUNTS };
  const next = { ...EMPTY_COUNTS };
  for (const r of msg.reactions) {
    next[r.key] = r.count;
  }
  return next;
}

export function buildReactionSummaries(
  counts: Record<ReactionKey, number>,
  existing: ReactionSummary[] = []
): ReactionSummary[] {
  return (Object.keys(REACTION_META) as ReactionKey[])
    .filter((k) => counts[k] > 0)
    .map((k) => {
      const prev = existing.find((r) => r.key === k);
      return {
        key: k,
        count: counts[k],
        userReacted: prev ? prev.userReacted : false,
      };
    });
}

export function MessageBuilderPanel({
  conversations,
  conversation,
  profile,
  settings,
  platformMode,
  onChangePlatformMode,
  editingMessage,
  darkMode,
  showMetricsControls,
  onCancelEdit,
  onSubmitMessage,
  onSelectConversation,
  onCreateConversation,
  onUpdateConversationMeta,
  onUpdateProfile,
  onUpdateSettings,
  onAddSystemEvent,
  onAddCustomMember,
  onRemoveMember,
  onUpdateMemberRole,
  onAddPinnedItem,
  onRemovePinnedItem,
  onToggleDarkMode,
  onToggleMetricsControls,
  onCollapsePanel,
  onClearAllMessages,
  onResetDemo,
  playbackMode,
  playbackPaused,
  playbackProgress,
  testingVoiceId,
  vieneuStatus,
  onStartRecord,
  onStartVieNeuFromBeginning,
  onTogglePausePlayback,
  onStopPlayback,
  onTestVoice,
  onPreloadVieNeu,
  onClearVieNeuCache,
  exportState,
  exportResult,
  videoAspectRatio,
  onChangeVideoAspectRatio,
  onExportCombinedAudio,
  onExportFullVideo,
  onCancelExport,
  onClearExportResult,
}: MessageBuilderPanelProps) {
  const [panelTab, setPanelTab] = useState<'upload' | 'group' | 'room' | 'record'>(
    'upload'
  );

  const PLATFORMS: { id: PlatformMode; label: string; activeClass: string }[] = [
    {
      id: 'zalo',
      label: 'Zalo',
      activeClass: 'bg-[#0068ff] text-white shadow-xs',
    },
    {
      id: 'messenger',
      label: 'Messenger',
      activeClass: 'bg-[#0084ff] text-white shadow-xs',
    },
    {
      id: 'discord',
      label: 'Discord',
      activeClass: 'bg-[#5865f2] text-white shadow-xs',
    },
    {
      id: 'threads',
      label: 'Threads',
      activeClass:
        'bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] shadow-xs',
    },
  ];

  // Form state (syncs when editingMessage changes via key on parent)
  const [isMe, setIsMe] = useState<boolean>(editingMessage?.isMe ?? false);
  const [senderName, setSenderName] = useState<string>(
    editingMessage?.senderName ?? 'Nguyen Duc Thanh Phong'
  );
  const [senderAvatar, setSenderAvatar] = useState<AvatarKey>(
    editingMessage?.senderAvatar ?? 'duck_meme'
  );
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | undefined>(
    editingMessage?.customAvatarUrl
  );
  const [senderBadge, setSenderBadge] = useState<string>(
    editingMessage?.senderBadge ?? ''
  );
  const [verified, setVerified] = useState<boolean>(
    editingMessage?.verified ?? false
  );

  const [contentMode, setContentMode] = useState<'text_image' | 'file' | 'sticker'>(
    editingMessage?.kind === 'file'
      ? 'file'
      : editingMessage?.kind === 'sticker'
      ? 'sticker'
      : 'text_image'
  );
  const [text, setText] = useState<string>(editingMessage?.text ?? '');
  const [imageUrl, setImageUrl] = useState<string | undefined>(
    editingMessage?.imageUrl
  );
  const [imageCaption, setImageCaption] = useState<string>(
    sanitizeImageCaption(editingMessage?.imageCaption) ?? ''
  );
  const [fileName, setFileName] = useState<string>(
    editingMessage?.file?.name ?? ''
  );
  const [fileSize, setFileSize] = useState<string>(
    editingMessage?.file?.size ?? '1.2 MB'
  );
  const [fileExt, setFileExt] = useState<string>(
    editingMessage?.file?.ext ?? 'PDF'
  );
  const [stickerId, setStickerId] = useState<string>(
    editingMessage?.stickerId ?? ZALO_STICKERS[0].id
  );

  // Reply quote state
  const [replySender, setReplySender] = useState<string>(
    editingMessage?.replyTo?.senderName ?? ''
  );
  const [replySnippet, setReplySnippet] = useState<string>(
    editingMessage?.replyTo?.snippet ?? ''
  );
  const [replyMessageId, setReplyMessageId] = useState<string>(
    editingMessage?.replyTo?.messageId ?? ''
  );

  const [timestamp, setTimestamp] = useState<string>(
    editingMessage?.timestamp ?? currentTimeHHMM()
  );
  const [status, setStatus] = useState<'sent' | 'seen'>(
    editingMessage?.status === 'seen' ? 'seen' : 'sent'
  );
  const [reactionCounts, setReactionCounts] = useState<Record<ReactionKey, number>>(
    () => countsFromMessage(editingMessage)
  );
  const [commentCount, setCommentCount] = useState<number>(
    editingMessage?.commentCount ?? 0
  );
  const [repostCount, setRepostCount] = useState<number>(
    editingMessage?.repostCount ?? 0
  );
  const [shareCount, setShareCount] = useState<number>(
    editingMessage?.shareCount ?? 0
  );

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const msgImageInputRef = useRef<HTMLInputElement>(null);
  const fileAttachInputRef = useRef<HTMLInputElement>(null);

  const handleReadFileAsDataUrl = (
    file: File,
    onDone: (dataUrl: string) => void
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onDone(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const setCountForKey = (key: ReactionKey, val: number) => {
    const clamped = Math.max(0, Math.min(9999, Math.floor(val || 0)));
    setReactionCounts((prev) => ({ ...prev, [key]: clamped }));
  };

  const canSubmit =
    contentMode === 'sticker'
      ? true
      : contentMode === 'file'
      ? fileName.trim().length > 0
      : Boolean(text.trim() || imageUrl);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const resolvedKind: MessageUploadDraft['kind'] =
      contentMode === 'sticker'
        ? 'sticker'
        : contentMode === 'file'
        ? 'file'
        : imageUrl
        ? 'image'
        : 'text';

    const resolvedReply: ReplyQuote | undefined =
      replySender.trim() && replySnippet.trim()
        ? {
            messageId: replyMessageId || `ref_${Date.now()}`,
            senderName: replySender.trim(),
            snippet: replySnippet.trim(),
          }
        : undefined;

    onSubmitMessage({
      editingMessageId: editingMessage?.id,
      isMe,
      senderName: isMe ? profile.name : senderName.trim() || 'Người dùng Zalo',
      senderAvatar: isMe ? profile.avatarKey : senderAvatar,
      customAvatarUrl: isMe ? profile.customAvatarUrl : customAvatarUrl,
      senderBadge: senderBadge.trim() || undefined,
      verified,
      kind: resolvedKind,
      text: contentMode === 'text_image' ? text.trim() : fileName.trim(),
      imageUrl: contentMode === 'text_image' ? imageUrl : undefined,
      imageCaption:
        contentMode === 'text_image'
          ? imageCaption.trim() || undefined
          : undefined,
      file:
        contentMode === 'file'
          ? {
              name: fileName.trim(),
              size: fileSize.trim() || '1.0 MB',
              ext: (fileExt.trim() || 'FILE').toUpperCase().slice(0, 4),
            }
          : undefined,
      stickerId: contentMode === 'sticker' ? stickerId : undefined,
      replyTo: resolvedReply,
      timestamp: timestamp.trim() || currentTimeHHMM(),
      status,
      reactionCounts,
      commentCount,
      repostCount,
      shareCount,
    });

    if (!editingMessage) {
      setText('');
      setImageUrl(undefined);
      setImageCaption('');
      setFileName('');
      setReplySender('');
      setReplySnippet('');
      setReplyMessageId('');
      setTimestamp(currentTimeHHMM());
      setReactionCounts({ ...EMPTY_COUNTS });
      setCommentCount(0);
      setRepostCount(0);
      setShareCount(0);
    }
  };

  const handleUseMemberAsSender = (member: GroupMember) => {
    setPanelTab('upload');
    if (member.id === 'me') {
      setIsMe(true);
      setSenderBadge(member.role !== 'Thành viên' ? member.role : '');
      return;
    }
    setIsMe(false);
    setSenderName(member.name);
    setSenderAvatar(member.avatarKey);
    setCustomAvatarUrl(member.customAvatarUrl);
    setSenderBadge(member.role !== 'Thành viên' ? member.role : '');
  };

  const totalEmotes = (Object.values(reactionCounts) as number[]).reduce(
    (sum, n) => sum + n,
    0
  );

  // Merge active room members + fallback presets for quick-pick sender chips
  const quickSenderOptions: {
    name: string;
    avatarKey: AvatarKey;
    customAvatarUrl?: string;
    label: string;
    role?: string;
  }[] = [
    ...conversation.members
      .filter((m) => m.id !== 'me')
      .map((m) => ({
        name: m.name,
        avatarKey: m.avatarKey,
        customAvatarUrl: m.customAvatarUrl,
        label: m.name,
        role: m.role !== 'Thành viên' ? m.role : undefined,
      })),
    ...PRESET_SENDERS.filter(
      (p) => !conversation.members.some((m) => m.name === p.name)
    ),
  ];

  const replyCandidates = conversation.messages.filter(
    (m) => m.kind !== 'system' && !m.recalled
  );

  return (
    <aside
      aria-label="Bảng mô phỏng và tùy chỉnh"
      className="w-full md:w-[370px] lg:w-[390px] max-w-full min-w-0 shrink-0 h-full bg-white dark:bg-slate-900 border-r border-[#e5e7eb] dark:border-slate-800 flex flex-col overflow-hidden"
    >
      {/* Top Studio Tab Bar */}
      <div className="px-4 pt-3.5 pb-0 border-b border-[#e5e7eb] dark:border-slate-800 shrink-0">
        <div className="flex items-center justify-between gap-2 pb-2.5">
          <h2 className="text-[15px] font-semibold text-[#081c36] dark:text-slate-100 truncate min-w-0">
            Mô phỏng & Tùy chỉnh
          </h2>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleDarkMode(!darkMode)}
              title={darkMode ? 'Chế độ sáng' : 'Chế độ tối'}
              aria-label={darkMode ? 'Chế độ sáng' : 'Chế độ tối'}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            {onCollapsePanel && (
              <button
                type="button"
                onClick={onCollapsePanel}
                title="Thu gọn bảng điều khiển"
                aria-label="Thu gọn bảng điều khiển"
                className="hidden md:flex w-7 h-7 rounded-md items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Platform Switcher */}
        <div className="grid grid-cols-4 gap-1 bg-[#f1f3f6] dark:bg-slate-800 p-1 rounded-lg mb-2.5">
          {PLATFORMS.map((p) => {
            const active = platformMode === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onChangePlatformMode(p.id)}
                className={`py-1.5 px-2 rounded-md text-[12px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? p.activeClass
                    : 'text-[#475569] dark:text-slate-300 hover:text-[#081c36] dark:hover:text-white'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Toggle for "Đặt số" buttons on chat UI (lives exclusively in simulation tab) */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#f8fafc] dark:bg-slate-800/70 border border-[#e5e7eb] dark:border-slate-700/80 mb-2.5">
          <span className="text-[12px] font-medium text-[#475569] dark:text-slate-300 flex items-center gap-1.5 min-w-0 truncate">
            {showMetricsControls ? (
              <Eye className="w-3.5 h-3.5 text-[#0068ff] dark:text-[#38bdf8] shrink-0" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-[#7589a3] shrink-0" />
            )}
            <span className="truncate">Nút &ldquo;Đặt số&rdquo; trên chat</span>
          </span>
          <button
            type="button"
            onClick={onToggleMetricsControls}
            aria-pressed={!showMetricsControls}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold shrink-0 transition-colors ${
              showMetricsControls
                ? 'bg-white dark:bg-slate-900 border border-[#d8dee6] dark:border-slate-700 text-[#081c36] dark:text-slate-200 hover:bg-[#f1f3f6] dark:hover:bg-slate-800'
                : 'bg-[#0068ff] text-white'
            }`}
          >
            {showMetricsControls ? 'Ẩn đặt số' : 'Hiện đặt số'}
          </button>
        </div>

        {/* Quick Record & VieNeu Playback Strip (always 1-click accessible) */}
        <div className="flex items-center gap-1.5 mb-2">
          {playbackMode === 'idle' ? (
            <>
              <button
                type="button"
                onClick={onStartRecord}
                disabled={conversation.messages.length === 0 || exportState !== null}
                title="Hiển thị các tin nhắn theo thứ tự thời gian"
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#dc2626] hover:bg-red-700 disabled:opacity-45 text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Disc className="w-3.5 h-3.5 shrink-0" />
                <span>Record ({normalizeRecordDelay(settings.recordDelaySec).toFixed(1)}s)</span>
              </button>
              <button
                type="button"
                onClick={onStartVieNeuFromBeginning}
                disabled={conversation.messages.length === 0 || exportState !== null}
                title="Đọc toàn bộ đoạn chat từ đầu bằng giọng VieNeu"
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#0068ff] hover:bg-[#0055d4] disabled:opacity-45 text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span>Giọng VieNeu</span>
              </button>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg bg-[#e5efff] dark:bg-sky-950/70 border border-[#0068ff]/40">
              <span className="text-[11.5px] font-semibold text-[#0068ff] dark:text-[#38bdf8] truncate tabular-nums">
                {playbackMode === 'recording' ? 'Record' : 'VieNeu'}{' '}
                {playbackProgress
                  ? `${playbackProgress.current}/${playbackProgress.total}`
                  : ''}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onTogglePausePlayback}
                  title={playbackPaused ? 'Tiếp tục' : 'Tạm dừng'}
                  className="p-1 rounded bg-white dark:bg-slate-900 border border-[#d8dee6] dark:border-slate-700 text-[#081c36] dark:text-slate-200"
                >
                  {playbackPaused ? (
                    <Play className="w-3 h-3" />
                  ) : (
                    <Pause className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onStopPlayback}
                  title="Dừng phát"
                  className="px-2 py-1 rounded bg-[#dc2626] text-white text-[11px] font-semibold flex items-center gap-1"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>Dừng</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Export Combined Audio & Full Video Row */}
        {exportState ? (
          <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-[#e5efff]/70 dark:bg-sky-950/50 border border-[#0068ff]/40 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
              <span className="text-[#081c36] dark:text-slate-100 truncate">
                {exportState.message}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-bold text-[#0068ff] dark:text-[#38bdf8] tabular-nums">
                  {exportState.percent}%
                </span>
                <button
                  type="button"
                  onClick={onCancelExport}
                  className="text-[#dc2626] font-semibold hover:underline"
                >
                  Hủy
                </button>
              </div>
            </div>
            <div className="w-full h-1 rounded-full bg-[#e2e8f0] dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-[#0068ff] transition-all duration-200"
                style={{ width: `${Math.max(4, exportState.percent)}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={onExportCombinedAudio}
              disabled={conversation.messages.length === 0 || playbackMode !== 'idle'}
              title="Xuất toàn bộ chuỗi giọng VieNeu thành 1 file ghi âm WAV"
              className="flex-1 py-1.5 px-2 rounded-lg border border-[#0068ff]/50 bg-[#e5efff]/50 dark:bg-sky-950/40 hover:bg-[#e5efff] dark:hover:bg-sky-950/70 disabled:opacity-45 text-[#0068ff] dark:text-[#38bdf8] text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
            >
              <FileAudio className="w-3.5 h-3.5 shrink-0" />
              <span>Xuất ghi âm (.wav)</span>
            </button>
            <button
              type="button"
              onClick={onExportFullVideo}
              disabled={conversation.messages.length === 0 || playbackMode !== 'idle'}
              title="Xuất thành 1 video đầy đủ đồng bộ giọng đọc VieNeu"
              className="flex-1 py-1.5 px-2 rounded-lg bg-[#0f172a] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-45 text-white dark:text-[#0f172a] text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5 shrink-0" />
              <span>Xuất video đầy đủ</span>
            </button>
            {exportResult && (
              <button
                type="button"
                onClick={() =>
                  triggerBrowserDownload(exportResult.url, exportResult.filename)
                }
                title={`Tải lại ${exportResult.filename}`}
                className="p-1.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f1f3f6] text-[#0068ff] shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {(vieneuStatus.status === 'downloading' ||
          vieneuStatus.status === 'initializing' ||
          vieneuStatus.status === 'synthesizing') && (
          <div className="mb-2.5 px-2.5 py-1.5 rounded-md bg-[#f8fafc] dark:bg-slate-800 border border-[#e5e7eb] dark:border-slate-700 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-slate-300">
              <span className="truncate">{vieneuStatus.message}</span>
              {vieneuStatus.status !== 'synthesizing' && (
                <span className="font-semibold text-[#0068ff] dark:text-[#38bdf8] tabular-nums shrink-0">
                  {vieneuStatus.percent}%
                </span>
              )}
            </div>
            <div className="w-full h-1 rounded-full bg-[#e2e8f0] dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-[#0068ff] transition-all duration-200"
                style={{
                  width: `${
                    vieneuStatus.status === 'synthesizing'
                      ? 100
                      : Math.max(4, vieneuStatus.percent)
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {/* 4 Studio Tabs */}
        <div className="grid grid-cols-4 gap-1 bg-[#f1f3f6] dark:bg-slate-800 p-1 rounded-lg mb-3">
          <button
            type="button"
            onClick={() => setPanelTab('upload')}
            className={`py-1.5 px-1 rounded-md text-[11.5px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
              panelTab === 'upload'
                ? 'bg-white dark:bg-slate-900 text-[#0068ff] dark:text-[#38bdf8] shadow-xs'
                : 'text-[#475569] dark:text-slate-300 hover:text-[#081c36]'
            }`}
          >
            <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {editingMessage ? 'Sửa tin' : 'Tải tin'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPanelTab('group')}
            className={`py-1.5 px-1 rounded-md text-[11.5px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
              panelTab === 'group'
                ? 'bg-white dark:bg-slate-900 text-[#0068ff] dark:text-[#38bdf8] shadow-xs'
                : 'text-[#475569] dark:text-slate-300 hover:text-[#081c36]'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Nhóm</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelTab('room')}
            className={`py-1.5 px-1 rounded-md text-[11.5px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
              panelTab === 'room'
                ? 'bg-white dark:bg-slate-900 text-[#0068ff] dark:text-[#38bdf8] shadow-xs'
                : 'text-[#475569] dark:text-slate-300 hover:text-[#081c36]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Phòng</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelTab('record')}
            className={`py-1.5 px-1 rounded-md text-[11.5px] font-medium flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
              panelTab === 'record'
                ? 'bg-white dark:bg-slate-900 text-[#0068ff] dark:text-[#38bdf8] shadow-xs'
                : 'text-[#475569] dark:text-slate-300 hover:text-[#081c36]'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Giọng</span>
          </button>
        </div>
      </div>

      {/* Tab Body */}
      {panelTab === 'upload' ? (
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-4"
        >
          {editingMessage && (
            <div className="p-2.5 rounded-lg bg-[#e5efff] dark:bg-sky-950/60 border border-[#c7ddff] dark:border-sky-800 flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[#0068ff] dark:text-[#38bdf8]">
                Đang chỉnh sửa tin nhắn đã chọn
              </span>
              <button
                type="button"
                onClick={onCancelEdit}
                className="text-[12px] font-semibold text-[#081c36] dark:text-slate-200 hover:underline"
              >
                Hủy sửa
              </button>
            </div>
          )}

          {/* Sender Side Toggle */}
          <div>
            <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
              Người gửi
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsMe(false)}
                className={`py-2 px-3 rounded-lg border text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  !isMe
                    ? 'border-[#0068ff] bg-[#e5efff]/70 dark:bg-sky-950/60 text-[#0068ff] dark:text-[#38bdf8]'
                    : 'border-[#e5e7eb] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#f8fafc] dark:hover:bg-slate-800'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Người khác (Trái)</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMe(true)}
                className={`py-2 px-3 rounded-lg border text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  isMe
                    ? 'border-[#0068ff] bg-[#e5efff]/70 dark:bg-sky-950/60 text-[#0068ff] dark:text-[#38bdf8]'
                    : 'border-[#e5e7eb] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#f8fafc] dark:hover:bg-slate-800'
                }`}
              >
                <span>{profile.name} (Phải)</span>
              </button>
            </div>
          </div>

          {/* Name & Avatar Section (for other senders) */}
          {!isMe && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
                  Tên người gửi
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Nhập tên hiển thị..."
                  className="w-full h-9 px-3 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13.5px] text-[#081c36] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
                />
                {/* Quick sender presets + active group members */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {quickSenderOptions.slice(0, 8).map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setSenderName(p.name);
                        setSenderAvatar(p.avatarKey);
                        setCustomAvatarUrl(p.customAvatarUrl);
                        setSenderBadge(p.role ?? '');
                      }}
                      className={`px-2 py-1 rounded text-[11.5px] font-medium border transition-colors ${
                        senderName === p.name &&
                        customAvatarUrl === p.customAvatarUrl
                          ? 'border-[#0068ff] bg-[#e5efff] text-[#0068ff] dark:bg-sky-950 dark:text-[#38bdf8]'
                          : 'border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 text-[#475569] dark:text-slate-300 hover:bg-[#eef0f5]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Avatar Upload + Presets */}
              <div>
                <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
                  Avatar người gửi
                </label>
                <div className="flex items-center gap-3">
                  <Avatar
                    avatarKey={senderAvatar}
                    customUrl={customAvatarUrl}
                    name={senderName || 'U'}
                    size={46}
                  />

                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleReadFileAsDataUrl(file, (url) =>
                          setCustomAvatarUrl(url)
                        );
                      }
                      e.target.value = '';
                    }}
                  />

                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-md border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f8fafc] dark:hover:bg-slate-700 text-[12.5px] font-medium text-[#081c36] dark:text-slate-200 flex items-center gap-1.5 transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#0068ff]" />
                        <span>Tải ảnh avatar</span>
                      </button>

                      {customAvatarUrl && (
                        <button
                          type="button"
                          onClick={() => setCustomAvatarUrl(undefined)}
                          className="px-2 py-1.5 rounded-md text-[12px] text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          Xóa
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {PRESET_AVATARS.map((av) => (
                        <button
                          key={av.key}
                          type="button"
                          title={av.label}
                          onClick={() => {
                            setSenderAvatar(av.key);
                            setCustomAvatarUrl(undefined);
                          }}
                          className={`rounded-full p-0.5 border transition-all ${
                            !customAvatarUrl && senderAvatar === av.key
                              ? 'border-[#0068ff] scale-105'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          <Avatar
                            avatarKey={av.key}
                            name={senderName || av.label}
                            size={24}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Badge / Role & Verified Toggle */}
          <div className="p-2.5 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#475569] dark:text-slate-300">
                Nhãn vai trò & Tích xanh
              </span>
              <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#081c36] dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(e) => setVerified(e.target.checked)}
                  className="accent-[#0068ff]"
                />
                <BadgeCheck className="w-3.5 h-3.5 text-[#0068ff]" />
                <span>Tích xanh</span>
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={senderBadge}
                onChange={(e) => setSenderBadge(e.target.value)}
                placeholder="VD: Trưởng nhóm, QTV, MOD..."
                className="flex-1 h-8 px-2.5 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
              />
              {senderBadge && (
                <button
                  type="button"
                  onClick={() => setSenderBadge('')}
                  className="px-2 h-8 rounded text-[11.5px] text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  Xóa
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {BADGE_PRESETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSenderBadge(senderBadge === b ? '' : b)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                    senderBadge === b
                      ? 'border-[#0068ff] bg-[#e5efff] text-[#0068ff] dark:bg-sky-950 dark:text-[#38bdf8]'
                      : 'border-[#e5e7eb] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Message Content Type Switcher */}
          <div>
            <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
              Loại nội dung
            </label>
            <div className="grid grid-cols-3 gap-1 bg-[#f1f3f6] dark:bg-slate-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setContentMode('text_image')}
                className={`py-1.5 px-2 rounded text-[12px] font-medium flex items-center justify-center gap-1 ${
                  contentMode === 'text_image'
                    ? 'bg-white dark:bg-slate-900 text-[#0068ff] dark:text-[#38bdf8] shadow-xs'
                    : 'text-[#475569] dark:text-slate-300'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Chữ / Ảnh</span>
              </button>
              <button
                type="button"
                onClick={() => setContentMode('file')}
                className={`py-1.5 px-2 rounded text-[12px] font-medium flex items-center justify-center gap-1 ${
                  contentMode === 'file'
                    ? 'bg-white dark:bg-slate-900 text-[#0068ff] dark:text-[#38bdf8] shadow-xs'
                    : 'text-[#475569] dark:text-slate-300'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>File</span>
              </button>
              <button
                type="button"
                onClick={() => setContentMode('sticker')}
                className={`py-1.5 px-2 rounded text-[12px] font-medium flex items-center justify-center gap-1 ${
                  contentMode === 'sticker'
                    ? 'bg-white dark:bg-slate-900 text-[#0068ff] dark:text-[#38bdf8] shadow-xs'
                    : 'text-[#475569] dark:text-slate-300'
                }`}
              >
                <Smile className="w-3.5 h-3.5" />
                <span>Sticker</span>
              </button>
            </div>
          </div>

          {contentMode === 'text_image' && (
            <>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
                  Nội dung tin nhắn
                </label>
                <textarea
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Nhập nội dung tin nhắn..."
                  className="w-full px-3 py-2 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13.5px] text-[#081c36] dark:text-slate-100 placeholder:text-[#7589a3] focus:outline-none focus:ring-2 focus:ring-[#0068ff] resize-y"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
                  Hình ảnh đính kèm (tùy chọn)
                </label>

                <input
                  ref={msgImageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleReadFileAsDataUrl(file, (url) => setImageUrl(url));
                    }
                    e.target.value = '';
                  }}
                />

                {imageUrl ? (
                  <div className="rounded-lg border border-[#d8dee6] dark:border-slate-700 p-2.5 space-y-2 bg-[#f8fafc] dark:bg-slate-800/50">
                    <div className="relative rounded-md overflow-hidden border border-black/10 dark:border-white/10 bg-black/5">
                      <Image
                        src={imageUrl}
                        alt="Xem trước hình ảnh"
                        width={320}
                        height={180}
                        referrerPolicy="no-referrer"
                        className="w-full max-h-40 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl(undefined);
                          setImageCaption('');
                        }}
                        aria-label="Xóa ảnh đính kèm"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={imageCaption}
                      onChange={(e) => setImageCaption(e.target.value)}
                      placeholder="Chú thích ảnh (tùy chọn)..."
                      className="w-full h-8 px-2.5 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px] focus:outline-none focus:ring-1 focus:ring-[#0068ff]"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => msgImageInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-lg border border-dashed border-[#cbd5e1] dark:border-slate-700 hover:border-[#0068ff] hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 text-[13px] font-medium text-[#475569] dark:text-slate-300 flex items-center justify-center gap-2 transition-colors"
                  >
                    <ImagePlus className="w-4 h-4 text-[#0068ff]" />
                    <span>Chọn hình ảnh để tải lên</span>
                  </button>
                )}
              </div>
            </>
          )}

          {contentMode === 'file' && (
            <div className="p-3 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/50 space-y-2.5">
              <input
                ref={fileAttachInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
                  const kb = file.size / 1024;
                  const sizeLabel =
                    kb > 1024
                      ? `${(kb / 1024).toFixed(1)} MB`
                      : `${Math.max(1, Math.round(kb))} KB`;
                  setFileName(file.name);
                  setFileSize(sizeLabel);
                  setFileExt(ext.slice(0, 4));
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileAttachInputRef.current?.click()}
                className="w-full py-2 px-3 rounded-md border border-dashed border-[#cbd5e1] dark:border-slate-600 text-[12.5px] font-medium flex items-center justify-center gap-1.5 hover:border-[#0068ff]"
              >
                <Upload className="w-3.5 h-3.5 text-[#0068ff]" />
                <span>Chọn file từ máy (hoặc nhập tay)</span>
              </button>

              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="Tên file (VD: Bao_cao_Q4.pdf)..."
                className="w-full h-8 px-2.5 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={fileSize}
                  onChange={(e) => setFileSize(e.target.value)}
                  placeholder="Dung lượng (VD: 2.4 MB)"
                  className="h-8 px-2.5 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px]"
                />
                <input
                  type="text"
                  value={fileExt}
                  onChange={(e) => setFileExt(e.target.value)}
                  placeholder="Đuôi (PDF, ZIP...)"
                  className="h-8 px-2.5 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12.5px] uppercase"
                />
              </div>
            </div>
          )}

          {contentMode === 'sticker' && (
            <div className="grid grid-cols-4 gap-2">
              {ZALO_STICKERS.map((stk) => {
                const active = stickerId === stk.id;
                return (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => setStickerId(stk.id)}
                    className={`rounded-lg p-2 flex flex-col items-center gap-1 border transition-all ${
                      stk.accentBg
                    } ${
                      active
                        ? 'border-[#0068ff] ring-2 ring-[#0068ff]/30 scale-[1.03]'
                        : 'border-black/10 dark:border-white/10 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span className="text-2xl">{stk.emoji}</span>
                    <span className="text-[10px] font-semibold text-[#475569] dark:text-slate-200 truncate w-full text-center">
                      {stk.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Optional Reply Quote */}
          <div className="p-2.5 rounded-lg border border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#475569] dark:text-slate-300 flex items-center gap-1">
                <Reply className="w-3.5 h-3.5 text-[#0068ff]" />
                <span>Trả lời / Trích dẫn tin nhắn</span>
              </span>
              {(replySender || replySnippet) && (
                <button
                  type="button"
                  onClick={() => {
                    setReplySender('');
                    setReplySnippet('');
                    setReplyMessageId('');
                  }}
                  className="text-[11.5px] text-[#dc2626] hover:underline"
                >
                  Bỏ trích dẫn
                </button>
              )}
            </div>

            {replyCandidates.length > 0 && (
              <select
                value={replyMessageId}
                onChange={(e) => {
                  const id = e.target.value;
                  setReplyMessageId(id);
                  const found = replyCandidates.find((m) => m.id === id);
                  if (found) {
                    setReplySender(found.senderName);
                    setReplySnippet(
                      found.text || found.file?.name || `[${found.kind}]`
                    );
                  }
                }}
                className="w-full h-8 px-2 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
              >
                <option value="">-- Chọn tin nhắn trong đoạn chat --</option>
                {replyCandidates.slice(-12).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.senderName}: {(m.text || `[${m.kind}]`).slice(0, 36)}
                  </option>
                ))}
              </select>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="text"
                value={replySender}
                onChange={(e) => setReplySender(e.target.value)}
                placeholder="Tên người gốc"
                className="h-8 px-2 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
              />
              <input
                type="text"
                value={replySnippet}
                onChange={(e) => setReplySnippet(e.target.value)}
                placeholder="Nội dung được trích dẫn..."
                className="col-span-2 h-8 px-2 rounded border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-900 text-[12px]"
              />
            </div>
          </div>

          {/* Timestamp & Outgoing Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
                Thời gian gửi
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={timestamp}
                  onChange={(e) => setTimestamp(e.target.value)}
                  placeholder="10:48"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13px] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0068ff]"
                />
                <button
                  type="button"
                  onClick={() => setTimestamp(currentTimeHHMM())}
                  title="Lấy giờ hiện tại"
                  className="h-9 px-2 rounded-lg border border-[#d8dee6] dark:border-slate-700 hover:bg-[#f1f3f6] dark:hover:bg-slate-800 text-[#7589a3] shrink-0"
                >
                  <Clock className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isMe && (
              <div>
                <label className="block text-[12.5px] font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
                  Trạng thái
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'sent' | 'seen')
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13px]"
                >
                  <option value="sent">Đã gửi</option>
                  <option value="seen">Đã xem</option>
                </select>
              </div>
            )}
          </div>

          {/* Emote / Reaction Count Editor */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[12.5px] font-semibold text-[#475569] dark:text-slate-300">
                Số lượng Emote / Cảm xúc
              </label>
              {totalEmotes > 0 && (
                <button
                  type="button"
                  onClick={() => setReactionCounts({ ...EMPTY_COUNTS })}
                  className="text-[11.5px] text-[#dc2626] hover:underline"
                >
                  Đặt về 0
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(REACTION_META) as ReactionKey[]).map((key) => {
                const count = reactionCounts[key];
                return (
                  <div
                    key={key}
                    className={`min-w-0 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border transition-colors ${
                      count > 0
                        ? 'border-[#0068ff]/60 bg-[#e5efff]/40 dark:bg-sky-950/40'
                        : 'border-[#e5e7eb] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/50'
                    }`}
                  >
                    <span
                      title={REACTION_META[key].label}
                      className="text-[14px] flex items-center gap-1 select-none min-w-0 flex-1"
                    >
                      <span className="shrink-0">{REACTION_META[key].emoji}</span>
                      <span className="text-[11px] text-[#7589a3] truncate">
                        {REACTION_META[key].label}
                      </span>
                    </span>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Giảm ${REACTION_META[key].label}`}
                        onClick={() => setCountForKey(key, count - 1)}
                        className="w-5 h-6 rounded bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-700 flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#eef0f5]"
                      >
                        <Minus className="w-2.5 h-2.5" />
                      </button>

                      <input
                        type="number"
                        min={0}
                        max={9999}
                        aria-label={`Số lượng ${REACTION_META[key].label}`}
                        value={count}
                        onChange={(e) =>
                          setCountForKey(key, Number(e.target.value))
                        }
                        className="w-9 h-6 text-center text-[12px] font-semibold tabular-nums bg-white dark:bg-slate-900 border border-[#d8dee6] dark:border-slate-700 rounded focus:outline-none focus:ring-1 focus:ring-[#0068ff]"
                      />

                      <button
                        type="button"
                        aria-label={`Tăng ${REACTION_META[key].label}`}
                        onClick={() => setCountForKey(key, count + 1)}
                        className="w-5 h-6 rounded bg-white dark:bg-slate-800 border border-[#d8dee6] dark:border-slate-700 flex items-center justify-center text-[#475569] dark:text-slate-300 hover:bg-[#eef0f5]"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Comment / Repost / Share Counts */}
            <div className="mt-3 pt-3 border-t border-[#e5e7eb] dark:border-slate-800">
              <label className="block text-[12px] font-semibold text-[#475569] dark:text-slate-300 mb-2">
                Số Bình luận, Đăng lại & Chia sẻ
              </label>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="block text-[11px] text-[#7589a3] mb-1">
                    Bình luận
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={999999}
                    value={commentCount}
                    onChange={(e) =>
                      setCommentCount(
                        Math.max(0, Math.floor(Number(e.target.value) || 0))
                      )
                    }
                    className="w-full h-8 px-2 text-center text-[12.5px] font-semibold tabular-nums rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <span className="block text-[11px] text-[#7589a3] mb-1">
                    Đăng lại
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={999999}
                    value={repostCount}
                    onChange={(e) =>
                      setRepostCount(
                        Math.max(0, Math.floor(Number(e.target.value) || 0))
                      )
                    }
                    className="w-full h-8 px-2 text-center text-[12.5px] font-semibold tabular-nums rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <span className="block text-[11px] text-[#7589a3] mb-1">
                    Chia sẻ
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={999999}
                    value={shareCount}
                    onChange={(e) =>
                      setShareCount(
                        Math.max(0, Math.floor(Number(e.target.value) || 0))
                      )
                    }
                    className="w-full h-8 px-2 text-center text-[12.5px] font-semibold tabular-nums rounded-lg border border-[#d8dee6] dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0068ff] hover:bg-[#0055d4] disabled:opacity-45 text-white text-[13.5px] font-semibold shadow-xs transition-colors"
          >
            {editingMessage
              ? 'Lưu cập nhật tin nhắn'
              : 'Tải tin nhắn lên đoạn chat'}
          </button>
        </form>
      ) : panelTab === 'group' ? (
        <GroupAndEventsTab
          conversation={conversation}
          onUpdateConversationMeta={onUpdateConversationMeta}
          onAddSystemEvent={onAddSystemEvent}
          onAddCustomMember={onAddCustomMember}
          onRemoveMember={onRemoveMember}
          onUpdateMemberRole={onUpdateMemberRole}
          onUseMemberAsSender={handleUseMemberAsSender}
        />
      ) : panelTab === 'record' ? (
        <RecordAndVoiceTab
          conversation={conversation}
          profile={profile}
          settings={settings}
          playbackMode={playbackMode}
          playbackPaused={playbackPaused}
          playbackProgress={playbackProgress}
          testingVoiceId={testingVoiceId}
          vieneuStatus={vieneuStatus}
          onUpdateSettings={onUpdateSettings}
          onStartRecord={onStartRecord}
          onStartVieNeuFromBeginning={onStartVieNeuFromBeginning}
          onTogglePausePlayback={onTogglePausePlayback}
          onStopPlayback={onStopPlayback}
          onTestVoice={onTestVoice}
          onPreloadVieNeu={onPreloadVieNeu}
          onClearVieNeuCache={onClearVieNeuCache}
          exportState={exportState}
          exportResult={exportResult}
          videoAspectRatio={videoAspectRatio}
          onChangeVideoAspectRatio={onChangeVideoAspectRatio}
          onExportCombinedAudio={onExportCombinedAudio}
          onExportFullVideo={onExportFullVideo}
          onCancelExport={onCancelExport}
          onClearExportResult={onClearExportResult}
        />
      ) : (
        <RoomSettingsTab
          conversations={conversations}
          activeConversation={conversation}
          profile={profile}
          settings={settings}
          onSelectConversation={onSelectConversation}
          onCreateConversation={onCreateConversation}
          onUpdateConversationMeta={onUpdateConversationMeta}
          onUpdateProfile={onUpdateProfile}
          onUpdateSettings={onUpdateSettings}
          onAddPinnedItem={onAddPinnedItem}
          onRemovePinnedItem={onRemovePinnedItem}
          onClearAllMessages={onClearAllMessages}
          onResetDemo={onResetDemo}
        />
      )}
    </aside>
  );
}
