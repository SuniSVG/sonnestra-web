export type NavTab = 'messages' | 'contacts' | 'cloud' | 'todo';

export type PlatformMode = 'zalo' | 'messenger' | 'discord' | 'threads';

export type ConversationType = 'community' | 'group' | 'direct' | 'cloud';

export type LabelCategory =
  | 'Tất cả'
  | 'Công việc'
  | 'Cộng đồng'
  | 'Bạn bè'
  | 'Ưu tiên';

export type ReactionKey = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';

export interface ReactionSummary {
  key: ReactionKey;
  count: number;
  userReacted: boolean;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  votedByMe: boolean;
}

export interface PollData {
  question: string;
  options: PollOption[];
  allowMultiple: boolean;
  totalVotes: number;
}

export interface FileAttachment {
  name: string;
  size: string;
  ext: string;
}

export interface ContactCardData {
  userId: string;
  name: string;
  phone: string;
  avatarKey: AvatarKey;
}

export interface ReplyQuote {
  messageId: string;
  senderName: string;
  snippet: string;
}

export type MessageKind =
  | 'text'
  | 'image'
  | 'file'
  | 'sticker'
  | 'contact'
  | 'poll'
  | 'system';

export interface ZaloMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar: AvatarKey;
  customAvatarUrl?: string;
  senderBadge?: string;
  verified?: boolean;
  isMe: boolean;
  kind: MessageKind;
  text?: string;
  imageUrl?: string;
  imageCaption?: string;
  file?: FileAttachment;
  stickerId?: string;
  contactCard?: ContactCardData;
  poll?: PollData;
  replyTo?: ReplyQuote;
  timestamp: string;
  createdAt: number;
  reactions: ReactionSummary[];
  commentCount?: number;
  repostCount?: number;
  shareCount?: number;
  status?: 'sending' | 'sent' | 'seen';
  recalled?: boolean;
}

export interface PinnedItem {
  id: string;
  messageId?: string;
  senderName: string;
  preview: string;
  hasImageThumb?: boolean;
  timestamp: string;
}

export interface GroupMember {
  id: string;
  name: string;
  avatarKey: AvatarKey;
  customAvatarUrl?: string;
  role: 'Trưởng nhóm' | 'Phó nhóm' | 'Thành viên';
  online: boolean;
  phone?: string;
}

export interface Conversation {
  id: string;
  name: string;
  type: ConversationType;
  avatarKey: AvatarKey;
  customAvatarUrl?: string;
  memberCount?: number;
  subtitle?: string;
  chatBackground?: string;
  chatBackgroundImage?: string;
  category?: Exclude<LabelCategory, 'Tất cả'>;
  pinned: boolean;
  muted: boolean;
  unreadCount: number;
  lastMessageText: string;
  lastMessageSender?: string;
  lastMessageTime: string;
  lastActivityAt: number;
  pinnedMessages: PinnedItem[];
  members: GroupMember[];
  sharedLinks: { id: string; title: string; url: string; date: string }[];
  messages: ZaloMessage[];
}

export interface ContactPerson {
  id: string;
  name: string;
  avatarKey: AvatarKey;
  phone: string;
  bio: string;
  online: boolean;
  lastSeen?: string;
  isFriend: boolean;
}

export interface FriendRequest {
  id: string;
  name: string;
  avatarKey: AvatarKey;
  mutualGroups: number;
  message: string;
  timeAgo: string;
}

export interface TodoItem {
  id: string;
  title: string;
  assigneeName: string;
  conversationId?: string;
  conversationName?: string;
  dueDate: string;
  completed: boolean;
  category: 'assigned_by_me' | 'to_do' | 'following';
}

export interface ZaloUserProfile {
  id: string;
  name: string;
  phone: string;
  bio: string;
  avatarKey: AvatarKey;
  customAvatarUrl?: string;
}

export type VoiceMode = 'per_person' | 'single';

export interface ZaloSettings {
  darkMode: boolean;
  enterToSend: boolean;
  autoReplyDemo: boolean;
  soundEnabled: boolean;
  showMetricsControls?: boolean;
  showTimestamps?: boolean;
  showSenderNames?: boolean;
  showReadReceipt?: boolean;
  recordDelaySec?: number;
  /** Phiên bản quy tắc delay. Bản lưu cũ (không có hoặc < 2) được đưa về mặc định mới một lần. */
  recordDelayRev?: number;
  recordWithVoice?: boolean;
  vieneuVoiceMode?: VoiceMode;
  vieneuSingleVoiceId?: string;
  vieneuSenderVoices?: Record<string, string>;
  vieneuSyncReveal?: boolean;
  vieneuPlaybackRate?: number;
  vieneuReadSystem?: boolean;
}

export type AvatarKey =
  | 'cho_dev'
  | 'cat_meme'
  | 'duck_meme'
  | 'minh_tuan'
  | 'ngoc_linh'
  | 'me'
  | 'cloud'
  | 'frontend_group'
  | 'nextjs_community'
  | 'football_group'
  | 'duc_qtv'
  | 'khanh_vy'
  | 'hoang_nam';

/** Khoảng chờ tối thiểu mỗi tin nhắn (giây). Tin đọc lâu hơn thì chờ đọc xong. */
export const RECORD_DELAY_DEFAULT_SEC = 1.0;
export const RECORD_DELAY_MIN_SEC = 0.1;
export const RECORD_DELAY_MAX_SEC = 3.0;
export const RECORD_DELAY_REV = 2;

/** Đưa giá trị delay về khoảng hợp lệ, làm tròn 0.1 s. */
export function normalizeRecordDelay(value: number | undefined | null): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : RECORD_DELAY_DEFAULT_SEC;
  const clamped = Math.max(RECORD_DELAY_MIN_SEC, Math.min(RECORD_DELAY_MAX_SEC, n));
  return Math.round(clamped * 10) / 10;
}
