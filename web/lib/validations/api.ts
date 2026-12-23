import { CREDIT_PACKS } from '@/config/pricing';
import { VIDEO_DURATIONS } from '../../config/pricing';
const CREDIT_PACK_IDS = CREDIT_PACKS.map((p) => p.id);
import { z } from 'zod';
import { VIENEU_VOICE_IDS } from '../vieneu/voice-ids';
import { lookGraphSchema } from '@/lib/lookbook-graph';
import { MINIMAL_MOTIONS } from '@/lib/minimal-ads/contract';
import { FM_MAX_SCRIPT_CHARS, FM_MAX_SEC, FM_MIN_SEC, FM_STEP_SEC } from '@/config/affiliate';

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

/** Minimal Ads: mỗi câu là một cảnh (lời đọc + phụ đề), mỗi cảnh một ảnh sản phẩm. */
export const minimalAdsSchema = z.object({
  lines: z
    .array(z.string().trim().min(1, 'Mỗi cảnh cần có nội dung').max(160, 'Mỗi câu tối đa 160 ký tự'))
    .min(1, 'Cần ít nhất 1 cảnh')
    .max(6, 'Tối đa 6 cảnh'),
  images: z
    .array(z.string().regex(REFERENCE_PATH_RE, 'Đường dẫn ảnh sản phẩm không hợp lệ'))
    .min(1, 'Cần ít nhất 1 ảnh sản phẩm')
    .max(6, 'Tối đa 6 ảnh sản phẩm'),
  aspectRatio: z.enum(['16:9', '9:16', '1:1']).default('9:16'),
  voice: z
    .string()
    .refine((v) => VIENEU_VOICE_IDS.includes(v), 'Giọng đọc không có trong danh sách')
    .optional(),
  gender: z.enum(['nu', 'nam']).optional(),
  subtitles: z.boolean().default(true),
  template: z.enum(['minimal', 'split', 'phone']).default('minimal'),
  motion: z.enum(MINIMAL_MOTIONS).default('auto'),
  logo: z.string().regex(REFERENCE_PATH_RE, 'Đường dẫn logo không hợp lệ').optional(),
  data: z.string().max(20000, 'Bảng dữ liệu tối đa 20KB').optional(),
  charts: z.enum(['auto', 'off']).default('auto'),
  exportFull: z.boolean().default(false),
});

/**
 * Dịch phụ đề video (chỉ admin). inputKey là đường dẫn tương đối trong thư mục video của VPS: "<thư mục>/<tệp>.<đuôi>".
 * Chặn "..", đường dẫn tuyệt đối và tệp ẩn. VPS kiểm tra lại trước khi đọc.
 */
export const VIDEO_TRANSLATE_INPUT_RE = /^[A-Za-z0-9_-]+\/[A-Za-z0-9_-][A-Za-z0-9._-]*\.(mp4|mov|mkv|webm)$/i;
export const translateOptionsSchema = z.object({
  inputKey: z.string().min(5).max(300).regex(VIDEO_TRANSLATE_INPUT_RE, 'Đường dẫn video không hợp lệ'),
  /** Đăng video đã dịch lên tab công khai khi xong, tự điền tiêu đề và mô tả (chỉ admin). */
  publish: z.boolean().optional(),
  /** Tên file gốc, dùng làm tiêu đề dự phòng. */
  originalName: z.string().max(200).optional(),
  /** Model dịch (chỉ nhận key, VPS map ra model thật): opus = OPUS-MT zh-vi, hachimi = HachimiMT-30. */
  model: z.enum(['opus', 'hachimi']).optional(),
});

/**
 * Affiliate Ads (Pika H3 Flex): người trong ảnh nói kịch bản. Chỉ nhận Pika và giọng Pika, không có VieNeu.
 * Thời lượng là bội của 5 giây. VPS chia đoạn và tính lại, nên web chỉ chặn đầu vào sai định dạng.
 */
export const affiliateOptionsSchema = z.object({
  script: z
    .string()
    .trim()
    .min(10, 'Kịch bản phải có ít nhất 10 ký tự')
    .max(FM_MAX_SCRIPT_CHARS, `Kịch bản tối đa ${FM_MAX_SCRIPT_CHARS} ký tự`),
  durationSec: z
    .number()
    .int()
    .min(FM_MIN_SEC)
    .max(FM_MAX_SEC)
    .refine((n) => n % FM_STEP_SEC === 0, 'Thời lượng phải là bội của 5 giây'),
  aspect: z.enum(['9:16', '16:9', '1:1']).default('9:16'),
  image: z.string().regex(REFERENCE_PATH_RE, 'Đường dẫn ảnh người mẫu không hợp lệ'),
});

/** Giọng đọc VieNeu độc lập (kind voice). Giọng để trống thì dùng giọng mặc định của VPS. */
export const voiceOptionsSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Nội dung đọc không được để trống')
    .max(1000, 'Nội dung đọc tối đa 1000 ký tự'),
  voice: z
    .string()
    .trim()
    .max(60)
    .refine((v) => v === '' || VIENEU_VOICE_IDS.includes(v), 'Giọng đọc không có trong danh sách VieNeu')
    .optional(),
  gender: z.enum(['nu', 'nam']).optional(),
  speed: z.number().min(0.5).max(2).optional(),
});

/** Pixel hóa ảnh AI (kind pixel). generate: vẽ khung rồi pixel hóa; upload: ảnh của người dùng; reprocess: khung gốc của job trước. */
export const pixelOptionsSchema = z.object({
  mode: z.enum(['generate', 'upload', 'reprocess']).default('generate'),
  cellSize: z.union([z.literal(16), z.literal(24), z.literal(32), z.literal(48), z.literal(64), z.literal(128)]).default(32),
  colors: z.number().int().min(8, 'Số màu tối thiểu là 8').max(32, 'Số màu tối đa là 32').default(16),
  removeBg: z.boolean().default(true),
  cleanup: z.boolean().default(true),
  layout: z.enum(['single', 'directions8', 'animation']).default('single'),
  frames: z.number().int().min(1).max(8).optional(),
  view: z.enum(['side', 'front', 'three_quarter']).default('side'),
  imageService: z.enum(['flux', 'minimax']).default('flux'),
  sourceJobId: z.string().uuid('Mã job nguồn không hợp lệ').optional(),
});

/** Tải nguồn (kind source): bắt buộc người dùng xác nhận quyền tải và sử dụng nội dung. Nền tảng do máy chủ suy ra từ URL. */
export const sourceOptionsSchema = z.object({
  url: z.string().trim().min(10, 'Đường dẫn quá ngắn').max(500, 'Đường dẫn quá dài'),
  quality: z.enum(['720p', '1080p', 'audio']).default('720p'),
  ownershipConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'Bạn cần xác nhận đây là nội dung của bạn hoặc bạn có quyền tải và sử dụng.' }),
  }),
});

export const createJobSchema = z.object({
  kind: z.enum(['video', 'image', 'script', 'minimal_ads', 'music', 'video_translate', 'affiliate_ads', 'voice', 'pixel', 'source']).default('video'),
  source: sourceOptionsSchema.optional(),
  pixel: pixelOptionsSchema.optional(),
  voice: voiceOptionsSchema.optional(),
  minimalAds: minimalAdsSchema.optional(),
  affiliate: affiliateOptionsSchema.optional(),
  translate: translateOptionsSchema.optional(),
  /** Tạo nhạc (Artes 1.0 Music). Simple: mô tả. Studio: lời, global metadata, giọng hát, arrangement. */
  music: z
    .object({
      mode: z.enum(['simple', 'studio']).default('simple'),
      title: z.string().max(100).optional(),
      description: z.string().max(1000).optional(),
      lyrics: z.string().max(3000).optional(),
      instrumental: z.boolean().default(false),
      globalMeta: z.string().max(3000).optional(),
      vocals: z.string().max(3000).optional(),
      arrangement: z.string().max(3000).optional(),
      duration: z.number().int().min(5).max(300),
      seed: z.number().int().min(0).max(2147483647).optional(),
      randomizeSeed: z.boolean().default(true),
      headroom: z.number().min(0).max(10).default(0),
      steps: z.number().int().min(1).max(100).default(30),
      guidance: z.number().min(0).max(10).default(1.7),
    })
    .superRefine((m, ctx) => {
      // Space yêu cầu mô tả bài hát ở cả hai chế độ (thiếu sẽ báo "Describe the song you want first")
      if ((m.description ?? '').trim().length < 10) {
        ctx.addIssue({ code: 'custom', path: ['description'], message: 'Mô tả bài hát phải có ít nhất 10 ký tự' });
      }
    })
    .optional(),
  imageService: z.enum(['flux', 'qwen', 'minimax']).default('flux'),
  /** 'hd': FLUX vẽ ~1 megapixel (ảnh trung gian của flow desktop). Bỏ trống = mặc định của VPS (thường 4K). */
  imageSize: z.enum(['hd']).optional(),
  /** Model dựng khung đầu cho video có ảnh tham chiếu. Bỏ trống = MiniMax (mặc định của VPS). */
  keyframeService: z.enum(['flux', 'minimax']).optional(),
  scriptOptions: z
    .object({
      parts: z.number().int().min(1).max(8).default(3),
      aspect: z.enum(['16:9', '9:16', '1:1']).default('9:16'),
      lang: z.enum(['vi', 'en']).default('vi'),
      secondsPerPart: z.number().int().min(5).max(60).default(10),
    })
    .optional(),
  // Độ dài tối thiểu được kiểm tra trong createJobForUser, vì job dịch video không cần mô tả.
  prompt: z
    .string()
    .max(3000, 'Ý tưởng mô tả không được vượt quá 3000 ký tự')
    .default(''),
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
    .max(9, 'Tối đa 9 ảnh tham chiếu')
    .default([]),
  lookbook: lookbookSchema.optional(),
  /** Chế độ hành động: tạo thêm bản video tăng tốc x1.25 bên cạnh bản thường (chỉ kind video). */
  actionMode: z.boolean().default(false),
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

/**
 * Mã nạp credit (redeem). Schema tạm để build chạy: các route đổi và quản lý mã
 * cần được đối chiếu lại với các trường thực tế của chúng.
 */
export const redeemCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(4, 'Mã không hợp lệ')
    .max(64, 'Mã không hợp lệ')
    .transform((s) => s.toUpperCase()),
});

export const createRedeemCodesSchema = z.object({
  count: z.number().int().min(1, 'Tạo ít nhất 1 mã').max(500, 'Tối đa 500 mã mỗi lần'),
  credits: z.number().int().min(1, 'Số credit phải lớn hơn 0').max(100000, 'Số credit quá lớn'),
  prefix: z
    .string()
    .trim()
    .max(12)
    .regex(/^[A-Za-z0-9-]*$/, 'Tiền tố chỉ gồm chữ, số và dấu gạch ngang')
    .optional(),
  maxUses: z.number().int().min(1).max(10000).default(1),
  expiresAt: z.string().datetime({ message: 'Ngày hết hạn không hợp lệ' }).optional(),
});

export const updateRedeemCodeSchema = z.object({
  id: z.string().min(1, 'ID mã là bắt buộc'),
  active: z.boolean().optional(),
  expiresAt: z.string().datetime({ message: 'Ngày hết hạn không hợp lệ' }).nullable().optional(),
});
