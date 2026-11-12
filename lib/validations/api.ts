import { z } from 'zod';

export const createOrderSchema = z.object({
  packId: z.enum(['pack_starter', 'pack_creator', 'pack_agency']),
});

export const sepayWebhookSchema = z.object({
  id: z.union([z.number(), z.string()]).transform((v) => String(v)),
  gateway: z.string().optional(),
  transactionDate: z.string().optional(),
  accountNumber: z.string().optional(),
  code: z.string().nullable().optional(),
  content: z.string().min(1, 'Nội dung chuyển khoản không được để trống'),
  transferType: z.string().optional(),
  transferAmount: z.number().positive('Số tiền chuyển khoản phải lớn hơn 0'),
  accumulated: z.number().optional(),
  subAccount: z.string().nullable().optional(),
  referenceCode: z.string().nullable().optional(),
  description: z.string().optional(),
});

export const createJobSchema = z.object({
  prompt: z
    .string()
    .min(10, 'Ý tưởng mô tả video phải có ít nhất 10 ký tự')
    .max(1000, 'Ý tưởng mô tả không được vượt quá 1000 ký tự'),
  duration: z.enum(['5s', '10s', '15s']).default('5s'),
  aspectRatio: z.enum(['16:9', '9:16', '1:1']).default('9:16'),
  resolution: z.enum(['720p', '1080p']).default('720p'),
  style: z.string().default('cinematic'),
  pipeline: z.enum(['text_to_video', 'image_to_video', 'long_video']).default('text_to_video'),
  referenceImages: z
    .array(z.string().url('Đường dẫn ảnh tham chiếu không hợp lệ'))
    .max(3, 'Tối đa 3 ảnh tham chiếu')
    .default([]),
});

export const adjustCreditsSchema = z.object({
  userId: z.string().min(1, 'User ID là bắt buộc'),
  delta: z.number().int('Credit delta phải là số nguyên').refine((d) => d !== 0, 'Delta không được bằng 0'),
  reason: z.string().min(5, 'Lý do điều chỉnh phải có ít nhất 5 ký tự'),
});

export const adminOrderConfirmSchema = z.object({
  orderId: z.string().min(1, 'Order ID là bắt buộc'),
  reason: z.string().min(5, 'Lý do xác nhận thủ công phải có ít nhất 5 ký tự'),
});

