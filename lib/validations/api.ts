import { CREDIT_PACKS } from '@/config/pricing';
import { VIDEO_DURATIONS } from '../../config/pricing';
const CREDIT_PACK_IDS = CREDIT_PACKS.map((p) => p.id);
import { z } from 'zod';
import { lookGraphSchema } from '@/lib/lookbook-graph';
import { REDEEM_CODE_RE, normalizeRedeemCode } from '@/lib/redeem/format';

export const createOrderSchema = z.object({
  // Lấy danh sách gói từ config để checkout và server luôn khớp nhau
  packId: z.enum(CREDIT_PACK_IDS as [string, ...string[]], {
    errorMap: () => ({ message: 'Gói credit không hợp lệ' }),
  }),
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

export const REFERENCE_BUCKET = 'reference-images';
/** <user_id>/<uuid>.<png|jpg|webp> — khớp với quy ước của worker */
export const REFERENCE_PATH_RE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/;

export const lookbookSchema = z.object({
  /** Form cũ: danh sách bộ đồ. Bỏ trống khi gửi graph. */
  outfits: z
    .array(z.string().trim().min(3, 'Mỗi bộ đồ tối thiểu 3 ký tự').max(200, 'Mỗi bộ đồ tối đa 200 ký tự'))
    .max(12, 'Tối đa 12 bộ đồ mỗi lookbook')
    .optional(),
  /** Graph đầy đủ từ canvas mới. Ưu tiên hơn outfits. */
  graph: lookGraphSchema.optional(),
  faces: z
    .array(z.string().regex(REFERENCE_PATH_RE, 'Đường dẫn ảnh khuôn mặt không hợp lệ'))
    .min(1, 'Cần ít nhất 1 ảnh khuôn mặt')
    .max(3, 'Tối đa 3 ảnh khuôn mặt'),
  /** Ảnh tham chiếu trang phục (import từ ảnh đồ), cùng định dạng đường dẫn như ảnh khuôn mặt. */
  outfitRefs: z
    .array(z.string().regex(REFERENCE_PATH_RE, 'Đường dẫn ảnh trang phục không hợp lệ'))
    .max(13) // tối đa 12 ảnh trang phục + 1 ảnh bối cảnh
    .optional(),
  aspectRatio: z.enum(['16:9', '9:16', '1:1']).default('9:16'),
}).refine((v) => v.graph || (v.outfits && v.outfits.length > 0), {
  message: 'Cần ít nhất 1 bộ đồ hoặc một graph lookbook',
});

export const createJobSchema = z.object({
  kind: z.enum(['video', 'image', 'prompt', 'script']).default('video'),
  imageService: z.enum(['flux', 'qwen']).default('flux'),
  /** 'hd': FLUX vẽ ~1 megapixel (ảnh trung gian của flow desktop). Bỏ trống = mặc định của VPS (thường 4K). */
  imageSize: z.enum(['hd']).optional(),
  /** Chế độ FLUX cho job ảnh (VPS v29). Bỏ trống thì VPS suy ra từ số ảnh. */
  imageMode: z.enum(['text', 'reference']).optional(),
  /** Chế độ Pika cho job video (VPS v29). Chỉ có nghĩa khi service là pika. Bỏ trống thì VPS suy ra. */
  pikaMode: z.enum(['text', 'first_frame', 'reference']).optional(),
  scriptOptions: z
    .object({
      parts: z.number().int().min(1).max(8).default(3),
      aspect: z.enum(['16:9', '9:16', '1:1']).default('9:16'),
      lang: z.enum(['vi', 'en']).default('vi'),
      secondsPerPart: z.number().int().min(5).max(60).default(10),
    })
    .optional(),
  promptOptions: z
    .object({
      target: z.enum(['video', 'image', 'general']).default('video'),
      seconds: z.number().min(0).max(60).optional(),
      lang: z.enum(['en', 'keep']).default('en'),
      anchor: z.string().trim().max(300).optional(),
      camera: z.enum(['locked', 'auto']).optional(),
      ratio: z.enum(['16:9', '9:16', '1:1']).optional(),
      extra: z.string().trim().max(500).optional(),
    })
    .optional(),
  prompt: z
    .string()
    .min(10, 'Ý tưởng mô tả video phải có ít nhất 10 ký tự')
    .max(1000, 'Ý tưởng mô tả không được vượt quá 1000 ký tự'),
  duration: z.enum(VIDEO_DURATIONS).default('5s'),
  aspectRatio: z.enum(['16:9', '9:16', '1:1']).default('9:16'),
  resolution: z.enum(['720p', '1080p']).default('720p'),
  style: z.string().default('cinematic'),
  pipeline: z.enum(['text_to_video', 'image_to_video', 'long_video']).default('text_to_video'),
  service: z.enum(['pika', 'wan', 'ltx']).default('pika'),
  voiceover: z
    .object({
      text: z.string().trim().min(1, 'Lời đọc không được để trống').max(500, 'Lời đọc tối đa 500 ký tự'),
      voice: z.string().trim().max(60).optional(),
      gender: z.enum(['nu', 'nam']).optional(),
      speed: z.number().min(0.5).max(2).optional(),
    })
    .optional(),
  referenceImages: z
    .array(z.string().regex(REFERENCE_PATH_RE, 'Đường dẫn ảnh tham chiếu không hợp lệ'))
    // Pika Reference nhận tối đa 9 ảnh; các loại khác tối đa 3 (kiểm tra theo loại trong create-job).
    .max(9, 'Tối đa 9 ảnh tham chiếu')
    .default([]),
  lookbook: lookbookSchema.optional(),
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


// ---- Mã quà tặng (migration 026) ----

/** Người dùng nhập mã: cho phép gõ chữ thường, dấu gạch, khoảng trắng; chuẩn hóa rồi mới kiểm tra. */
export const redeemCodeSchema = z.object({
  code: z
    .string({ required_error: 'Vui lòng nhập mã.' })
    .max(64, 'Mã không hợp lệ. Vui lòng kiểm tra lại.')
    .transform((v) => normalizeRedeemCode(v))
    .refine((v) => REDEEM_CODE_RE.test(v), 'Mã không hợp lệ. Vui lòng kiểm tra lại.'),
});

/** Admin tạo mã. `code` bỏ trống thì hệ thống tự sinh `count` mã ngẫu nhiên. */
export const createRedeemCodesSchema = z
  .object({
    code: z
      .string()
      .max(64)
      .transform((v) => normalizeRedeemCode(v))
      .refine((v) => v === '' || REDEEM_CODE_RE.test(v), 'Mã tùy chọn phải gồm 4-32 chữ hoặc số.')
      .optional(),
    count: z.number().int().min(1, 'Số lượng tối thiểu là 1').max(100, 'Tối đa 100 mã mỗi lần').default(1),
    label: z.string().trim().max(120, 'Ghi chú tối đa 120 ký tự').default(''),
    tokens: z.number().int().min(1, 'Tối thiểu 1 token').max(100000, 'Tối đa 100.000 token mỗi mã'),
    tokenValidDays: z.number().int().min(1).max(3650).nullable().optional(),
    startsAt: z.string().datetime({ offset: true }).nullable().optional(),
    expiresAt: z.string().datetime({ offset: true }).nullable().optional(),
    /** Tổng lượt dùng của mỗi mã. Bỏ trống: mã tự đặt không giới hạn, mã sinh hàng loạt mặc định 1 lượt. */
    maxRedemptions: z.number().int().min(1).max(1_000_000).nullable().optional(),
    // Quy cách nhập
    requirePurchase: z.boolean().default(true),
    minPaidOrders: z.number().int().min(0).max(1000).default(0),
    minPaidVnd: z.number().int().min(0).max(1_000_000_000).default(0),
    allowedPackIds: z.array(z.string().min(1).max(60)).max(30).nullable().optional(),
    requireActivePlan: z.boolean().default(false),
    minAccountAgeHours: z.number().int().min(0).max(24 * 365).default(0),
  })
  .refine((v) => !v.startsAt || !v.expiresAt || new Date(v.expiresAt) > new Date(v.startsAt), {
    message: 'Ngày hết hạn phải sau ngày bắt đầu.',
    path: ['expiresAt'],
  })
  .refine((v) => !v.expiresAt || new Date(v.expiresAt) > new Date(), {
    message: 'Ngày hết hạn phải ở tương lai.',
    path: ['expiresAt'],
  })
  .refine((v) => !(v.code && v.count > 1), {
    message: 'Mã tự đặt chỉ tạo được 1 mã. Bỏ trống mã để sinh nhiều mã ngẫu nhiên.',
    path: ['count'],
  });

export const updateRedeemCodeSchema = z.object({
  id: z.string().uuid('ID mã không hợp lệ'),
  active: z.boolean(),
});
