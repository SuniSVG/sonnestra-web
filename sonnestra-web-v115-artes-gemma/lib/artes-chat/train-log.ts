import crypto from 'node:crypto';
import { ARTES_CHAT } from '@/config/artes-chat';
import type { FeedbackReason, FeedbackRating, MessageRole, MessageStatus } from './types';

/**
 * Gửi hội thoại và phản hồi sang VPS lưu dữ liệu huấn luyện (repo artes-log).
 * CHỈ chạy trên server. Lỗi gửi không làm hỏng chat: nguồn chính vẫn là Supabase.
 *
 * Hợp đồng (cùng cách ký với lib/n8n và VPS film/signing):
 *   POST <ARTES_TRAIN_URL>, body JSON { eventId, sentAt, events: [...] }
 *   header x-sonnestra-timestamp: <unix giây>
 *   header x-sonnestra-signature: HMAC-SHA256(secret, "<timestamp>.<body>") hex
 */

export type TrainEvent =
  | {
      kind: 'conversation';
      id: string;
      userId: string;
      title: string;
      /** Bỏ trống thì giữ nguyên trạng thái cũ (VPS gộp từng trường). */
      archived?: boolean;
      deleted: boolean;
      createdAt: string;
      updatedAt: string;
    }
  | {
      kind: 'message';
      id: string;
      conversationId: string;
      userId: string;
      seq: number;
      role: MessageRole;
      content: string;
      status: MessageStatus;
      parentId: string | null;
      replacesId: string | null;
      errorCode: string | null;
      latencyMs: number | null;
      createdAt: string;
    }
  | {
      kind: 'feedback';
      id: string;
      messageId: string;
      conversationId: string;
      userId: string;
      rating: FeedbackRating | null;
      reasons: FeedbackReason[];
      comment: string;
      correctedText: string | null;
      deleted: boolean;
      updatedAt: string;
    };

export const TRAIN_SIG_HEADER = 'x-sonnestra-signature';
export const TRAIN_TS_HEADER = 'x-sonnestra-timestamp';

export function trainEnabled(): boolean {
  return ARTES_CHAT.trainEnabled;
}

export function signTrainBody(raw: string, timestamp: number, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.${raw}`).digest('hex');
}

/** Gửi một lô sự kiện. Thử lại một lần. Trả true khi VPS nhận. Không ném lỗi. */
export async function pushTrainEvents(events: TrainEvent[]): Promise<boolean> {
  if (!trainEnabled() || events.length === 0) return false;
  const raw = JSON.stringify({
    eventId: crypto.randomUUID(),
    sentAt: new Date().toISOString(),
    events,
  });

  for (let attempt = 1; attempt <= 2; attempt++) {
    const ts = Math.floor(Date.now() / 1000);
    try {
      const res = await fetch(ARTES_CHAT.trainUrl, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          [TRAIN_TS_HEADER]: String(ts),
          [TRAIN_SIG_HEADER]: signTrainBody(raw, ts, ARTES_CHAT.trainSecret),
        },
        body: raw,
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
      if (res.ok) return true;
      console.warn('[artes/train] HTTP', res.status);
    } catch (err) {
      console.warn('[artes/train] gửi thất bại', err instanceof Error ? err.name : 'unknown');
    }
  }
  return false;
}
