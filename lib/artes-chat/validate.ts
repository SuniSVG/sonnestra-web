import { z } from 'zod';
import { ARTES_LIMITS as ARTES_CHAT } from './limits';
import { FEEDBACK_REASONS } from './types';

const uuid = z.string().uuid();
const messageText = z.string().trim().min(1).max(ARTES_CHAT.maxMessageChars);

/**
 * POST /api/artes-chat/chat
 *  - gửi tin mới:          { conversationId?, message }
 *  - tạo lại câu trả lời:  { conversationId, regenerate: true }
 *  - sửa tin đã gửi:       { conversationId, editMessageId, message }
 */
export const chatBodySchema = z.union([
  z.object({
    conversationId: uuid.optional(),
    message: messageText,
  }).strict(),
  z.object({
    conversationId: uuid,
    regenerate: z.literal(true),
  }).strict(),
  z.object({
    conversationId: uuid,
    editMessageId: uuid,
    message: messageText,
  }).strict(),
]);

export const listQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  archived: z.enum(['0', '1']).optional(),
  limit: z.coerce.number().int().min(1).max(ARTES_CHAT.listLimit).optional(),
});

export const patchConversationSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    isPinned: z.boolean().optional(),
    archived: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'empty_patch' });

export const createConversationSchema = z
  .object({ title: z.string().trim().min(1).max(200).optional() })
  .strict();

/** PUT /api/artes-chat/messages/:id/feedback */
export const feedbackBodySchema = z
  .object({
    rating: z.enum(['like', 'dislike']),
    reasons: z.array(z.enum(FEEDBACK_REASONS)).max(FEEDBACK_REASONS.length).default([]),
    comment: z.string().trim().max(1000).default(''),
    correctedText: z.string().trim().max(20000).nullable().optional(),
  })
  .strict();

export const uuidSchema = uuid;
