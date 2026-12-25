export type MessageRole = 'user' | 'assistant';

export type MessageStatus =
  | 'pending'
  | 'streaming'
  | 'complete'
  | 'stopped'
  | 'truncated'
  | 'error'
  | 'superseded';

export type FeedbackRating = 'like' | 'dislike';

/** Lý do khi không thích câu trả lời. Dùng chung client và server (không import API của Node). */
export const FEEDBACK_REASONS = [
  'inaccurate',
  'incomplete',
  'unhelpful',
  'off_topic',
  'bad_format',
  'too_long',
  'too_short',
  'wrong_language',
  'unsafe',
  'other',
] as const;

export type FeedbackReason = (typeof FEEDBACK_REASONS)[number];

export const FEEDBACK_REASON_LABELS: Record<FeedbackReason, string> = {
  inaccurate: 'Sai thông tin',
  incomplete: 'Thiếu ý',
  unhelpful: 'Không giải quyết được việc',
  off_topic: 'Lạc đề',
  bad_format: 'Trình bày khó đọc',
  too_long: 'Quá dài',
  too_short: 'Quá ngắn',
  wrong_language: 'Sai ngôn ngữ',
  unsafe: 'Không phù hợp',
  other: 'Lý do khác',
};

export interface ConversationDTO {
  id: string;
  title: string;
  isPinned: boolean;
  messageCount: number;
  lastMessageAt: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface MessageDTO {
  id: string;
  seq: number;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  errorCode: string | null;
  latencyMs: number | null;
  tokensInEst: number;
  tokensOutEst: number;
  /** Với tin đã sửa: id của tin gốc. */
  replacesId: string | null;
  createdAt: string;
}

export interface FeedbackDTO {
  messageId: string;
  rating: FeedbackRating;
  reasons: FeedbackReason[];
  comment: string;
  correctedText: string | null;
  updatedAt: string;
}

export interface ArtifactDTO {
  id: string;
  messageId: string | null;
  kind: 'code' | 'table';
  title: string;
  language: string | null;
  content: string;
  createdAt: string;
}

export type ArtesErrorCode =
  | 'unauthorized'
  | 'bad_request'
  | 'not_found'
  | 'rate_limited'
  | 'not_configured'
  | 'upstream_unavailable'
  | 'upstream_timeout'
  | 'upstream_schema'
  | 'upstream_error'
  | 'voice_too_large'
  | 'insufficient_credits'
  | 'daily_limit'
  | 'internal';
