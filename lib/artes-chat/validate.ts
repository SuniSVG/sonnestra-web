import { z } from 'zod';
import { ARTES_LIMITS as ARTES_CHAT } from './limits';

const uuid = z.string().uuid();

/**
 * POST /api/artes-chat/chat
 *  - gửi tin mới:        { conversationId?, message }
 *  - tạo lại câu trả lời: { conversationId, regenerate: true }
 */
export const chatBodySchema = z.union([
  z.object({
    conversationId: uuid.optional(),
    message: z.string().trim().min(1).max(ARTES_CHAT.maxMessageChars),
  }).strict(),
  z.object({
    conversationId: uuid,
    regenerate: z.literal(true),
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

export const uuidSchema = uuid;
