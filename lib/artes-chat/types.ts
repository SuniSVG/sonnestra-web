export type MessageRole = 'user' | 'assistant';

export type MessageStatus =
  | 'pending'
  | 'streaming'
  | 'complete'
  | 'stopped'
  | 'truncated'
  | 'error'
  | 'superseded';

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
  createdAt: string;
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

/** Sự kiện SSE từ POST /api/artes-chat/chat. */
export type ChatEvent =
  | { type: 'meta'; conversationId: string; userMessageId: string; assistantMessageId: string; title: string }
  | { type: 'delta'; text: string }
  | { type: 'done'; status: MessageStatus; latencyMs: number; tokensOutEst: number; artifacts: number }
  | { type: 'error'; code: ArtesErrorCode; message: string };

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
  | 'internal';
