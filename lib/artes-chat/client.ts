'use client';

import type { ArtesErrorCode, ArtifactDTO, ConversationDTO, MessageDTO } from './types';

/** Lỗi phía trình duyệt, mang mã để hiển thị đúng thông điệp. */
export class ArtesClientError extends Error {
  constructor(public readonly code: ArtesErrorCode, message: string) {
    super(message);
  }
}

async function readError(res: Response): Promise<never> {
  let code: ArtesErrorCode = res.status === 401 ? 'unauthorized' : res.status === 429 ? 'rate_limited' : 'internal';
  let message = '';
  try {
    const j = await res.json();
    code = j?.error?.code ?? code;
    message = j?.error?.message ?? '';
  } catch {
    if ([502, 503, 504].includes(res.status)) code = 'upstream_unavailable';
  }
  throw new ArtesClientError(code, message || 'Có lỗi xảy ra.');
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) return readError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export interface ChatAccepted {
  conversationId: string;
  userMessageId: string;
  assistantMessageId: string;
  title: string;
}

export const api = {
  list: (q: string) =>
    apiJson<{ items: ConversationDTO[] }>(`/api/artes-chat/conversations${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  get: (id: string) =>
    apiJson<{ conversation: ConversationDTO; messages: MessageDTO[]; artifacts: ArtifactDTO[] }>(
      `/api/artes-chat/conversations/${id}`,
    ),
  /** Gửi câu hỏi (hoặc tạo lại). Server trả 202 ngay; câu trả lời đến sau qua get(). */
  chat: (body: { conversationId?: string; message?: string; regenerate?: true }) =>
    apiJson<ChatAccepted>('/api/artes-chat/chat', { method: 'POST', body: JSON.stringify(body) }),
  patch: (id: string, body: { title?: string; isPinned?: boolean; archived?: boolean }) =>
    apiJson<{ conversation: ConversationDTO }>(`/api/artes-chat/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  remove: (id: string) => apiJson<void>(`/api/artes-chat/conversations/${id}`, { method: 'DELETE' }),
};
