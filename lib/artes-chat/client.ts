'use client';

import type {
  ArtesErrorCode, ArtifactDTO, ConversationDTO, FeedbackDTO, FeedbackReason, FeedbackRating, MessageDTO,
} from './types';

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

export interface FeedbackBody {
  rating: FeedbackRating;
  reasons?: FeedbackReason[];
  comment?: string;
  correctedText?: string | null;
}

export const api = {
  list: (q: string) =>
    apiJson<{ items: ConversationDTO[] }>(`/api/chat/conversations${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  get: (id: string) =>
    apiJson<{
      conversation: ConversationDTO;
      messages: MessageDTO[];
      artifacts: ArtifactDTO[];
      feedback: FeedbackDTO[];
    }>(`/api/chat/conversations/${id}`),
  quota: () =>
    apiJson<{ unlimited: boolean; freeLeft: number; freePerDay: number; tokensPerChat: number }>('/api/chat/quota'),
  /** Gửi câu hỏi, tạo lại hoặc sửa tin. Server trả 202 ngay; câu trả lời đến sau qua get(). */
  chat: (body: { conversationId?: string; message?: string; regenerate?: true; editMessageId?: string; attachments?: Array<{ id: string; name: string; size: number; mime: string }> }) =>
    apiJson<ChatAccepted>('/api/chat/chat', { method: 'POST', body: JSON.stringify(body) }),
  /** Dừng một tin đang sinh. Câu trả lời dở (nếu có) vẫn được giữ. */
  stop: (messageId: string) =>
    apiJson<{ stopped: boolean }>(`/api/chat/messages/${messageId}/stop`, { method: 'POST' }),
  feedback: (messageId: string, body: FeedbackBody) =>
    apiJson<{ feedback: FeedbackDTO }>(`/api/chat/messages/${messageId}/feedback`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  clearFeedback: (messageId: string) =>
    apiJson<void>(`/api/chat/messages/${messageId}/feedback`, { method: 'DELETE' }),
  patch: (id: string, body: { title?: string; isPinned?: boolean; archived?: boolean }) =>
    apiJson<{ conversation: ConversationDTO }>(`/api/chat/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  remove: (id: string) => apiJson<void>(`/api/chat/conversations/${id}`, { method: 'DELETE' }),
  /** Gửi bản ghi âm (raw bytes) để nhận dạng thành chữ. Không lưu âm thanh. */
  transcribe: async (blob: Blob, locale: string): Promise<{ text: string }> => {
    const res = await fetch(`/api/chat/transcribe?lang=${locale.toLowerCase().startsWith('en') ? 'en' : 'vi'}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': blob.type || 'audio/webm' },
      body: blob,
    });
    if (!res.ok) return readError(res);
    return (await res.json()) as { text: string };
  },
};

/** Tải lên một tài liệu đính kèm. Chỉ nhận thông tin tệp, không nhận nội dung. */
export async function uploadDocument(file: File): Promise<{ id: string; name: string; size: number; mime: string }> {
  const res = await fetch('/api/chat/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
      'X-File-Mime': file.type || 'application/octet-stream',
    },
    body: file,
  });
  const data = (await res.json().catch(() => null)) as { attachment?: { id: string; name: string; size: number; mime: string } } | null;
  if (!res.ok || !data?.attachment) throw new Error('Không tải được tài liệu. Kiểm tra định dạng và dung lượng (tối đa 5 MB).');
  return data.attachment;
}
