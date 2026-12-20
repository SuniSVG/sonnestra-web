export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  priceVnd: number;
  /** Số phút video tương ứng với số credit (ước tính, hiển thị cho người dùng) */
  videoMinutes?: number;
  /** Giá quy đổi trên mỗi phút video (VND) */
  pricePerMinuteVnd?: number;
  popular?: boolean;
  description: string;
  features: string[];
  kind: 'credits' | 'plan';
  validityDays?: number;
  /** Gói thành viên: token hồi mỗi ngày trong kỳ (không tính token chính) */
  dailyRegenTokens?: number;
  maxConcurrent?: number;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: 'pack_trial',
    name: 'Dùng Thử',
    credits: 30,
    priceVnd: 15000,
    videoMinutes: 0.25,
    pricePerMinuteVnd: 60000,
    kind: 'credits',
    maxConcurrent: 1,
    description: 'Trải nghiệm lần đầu cho người mới, mỗi tài khoản mua 1 lần.',
    features: [
      '30 Credits tạo video',
      'Đủ làm 3 đoạn video 5s (720p)',
      'Hỗ trợ cả Text-to-Video & Image-to-Video',
      'Mỗi tài khoản mua một lần duy nhất',
      'Hoàn credit tự động khi lỗi hệ thống',
    ],
  },
  {
    id: 'pack_topup',
    name: 'Nạp Nhanh',
    credits: 60,
    priceVnd: 29000,
    videoMinutes: 0.5,
    pricePerMinuteVnd: 58000,
    kind: 'credits',
    maxConcurrent: 1,
    description: 'Mua thêm linh hoạt khi cần nạp nhanh ít credit.',
    features: [
      '60 Credits sử dụng ngay',
      'Tạo 6 đoạn video 5s hoặc 3 video 10s (720p)',
      'Đầy đủ tỉ lệ 16:9, 9:16, 1:1',
      'Lưu trữ video trên máy chủ VPS tốc độ cao',
      'Không giới hạn thời gian hết hạn credit',
    ],
  },
  {
    id: 'pack_boost',
    name: 'Nạp Mạnh',
    credits: 120,
    priceVnd: 55000,
    videoMinutes: 1,
    pricePerMinuteVnd: 55000,
    kind: 'credits',
    maxConcurrent: 1,
    description: 'Nạp nhiều hơn, giá mỗi phút thấp hơn cho nhu cầu thường xuyên.',
    features: [
      '120 Credits sử dụng ngay',
      'Tạo 12 đoạn video 5s hoặc 6 video 10s (720p)',
      'Đầy đủ tỉ lệ 16:9, 9:16, 1:1',
      'Lưu trữ video trên máy chủ VPS tốc độ cao',
      'Không giới hạn thời gian hết hạn credit',
    ],
  },
  {
    id: 'member_starter',
    name: 'Gói Khởi Đầu',
    credits: 80,
    priceVnd: 110000,
    kind: 'plan',
    validityDays: 30,
    dailyRegenTokens: 20,
    maxConcurrent: 1,
    description: '80 token chính khi đăng ký, hồi thêm 20 token mỗi ngày.',
    features: [],
  },
  {
    id: 'member_creator',
    name: 'Gói Sáng Tạo',
    credits: 200,
    priceVnd: 260000,
    kind: 'plan',
    validityDays: 30,
    dailyRegenTokens: 40,
    maxConcurrent: 2,
    popular: true,
    description: '200 token chính khi đăng ký, hồi thêm 40 token mỗi ngày.',
    features: [],
  },
  {
    id: 'member_agency',
    name: 'Gói Doanh Nghiệp',
    credits: 500,
    priceVnd: 600000,
    kind: 'plan',
    validityDays: 30,
    dailyRegenTokens: 80,
    maxConcurrent: 3,
    description: '500 token chính khi đăng ký, hồi thêm 80 token mỗi ngày.',
    features: [],
  },
  {
    id: 'member_bulk',
    name: 'Gói Sản Xuất',
    credits: 1333,
    priceVnd: 1500000,
    kind: 'plan',
    validityDays: 30,
    dailyRegenTokens: 150,
    maxConcurrent: 3,
    description: '1.333 token chính khi đăng ký, hồi thêm 150 token mỗi ngày.',
    features: [],
  },
];

/** Số ngày của một kỳ gói thành viên (dùng để quy đổi token hồi theo tháng) */
export const REGEN_WINDOW_DAYS = 30;
/** Quy đổi: 10 token = 1 video 5 giây (720p) */
export const TOKENS_PER_5S_VIDEO = 10;



/** Tổng token trong một kỳ gói = token chính + token hồi trong 30 ngày */
export function planMonthlyTotal(p: CreditPack): number {
  return p.credits + (p.dailyRegenTokens ?? 0) * REGEN_WINDOW_DAYS;
}

/** Số video 5 giây có thể tạo trong một kỳ gói */
export function videosPerMonth(p: CreditPack): number {
  return Math.floor(planMonthlyTotal(p) / TOKENS_PER_5S_VIDEO);
}

/** Thời lượng video hợp lệ: 5 đến 30 giây, mỗi bước 5 giây (1 đến 6 đoạn Wan/Pika/LTX). */
export const VIDEO_DURATIONS = ['5s', '10s', '15s', '20s', '25s', '30s'] as const;
export type VideoDuration = (typeof VIDEO_DURATIONS)[number];
/** Thời lượng tối đa một video (chế độ 30 giây). */
export const MAX_VIDEO_SECONDS = 30;
/** Mỗi 5 giây là một đoạn. Giá một đoạn: 720p 10 credit, 1080p 15 credit. */
export const VIDEO_CHUNK_SECONDS = 5;
const CHUNK_COST_720 = 10;
const CHUNK_COST_1080 = 15;

export function videoSecondsOf(d: VideoDuration): number {
  return parseInt(d, 10);
}

/** Số đoạn của một thời lượng: 5s = 1, 30s = 6. */
export function videoChunksOf(d: VideoDuration): number {
  return videoSecondsOf(d) / VIDEO_CHUNK_SECONDS;
}

export interface CreditCostRule {
  duration: VideoDuration;
  resolution: '720p' | '1080p';
  chunks: number; // Số đoạn 5 giây
  cost: number;
}

/**
 * Ma trận chi phí credit, sinh từ VIDEO_DURATIONS. Giá tuyến tính theo số đoạn:
 * 720p: 10 credit mỗi đoạn (5s = 10, 30s = 60). 1080p: 15 credit mỗi đoạn (30s = 90).
 */
export const CREDIT_COST_MATRIX: CreditCostRule[] = VIDEO_DURATIONS.flatMap((d) => [
  { duration: d, resolution: '720p' as const, chunks: videoChunksOf(d), cost: videoChunksOf(d) * CHUNK_COST_720 },
  { duration: d, resolution: '1080p' as const, chunks: videoChunksOf(d), cost: videoChunksOf(d) * CHUNK_COST_1080 },
]);

export function calculateVideoCreditCost(
  duration: VideoDuration,
  resolution: '720p' | '1080p'
): number {
  const match = CREDIT_COST_MATRIX.find(
    (item) => item.duration === duration && item.resolution === resolution
  );
  if (match) return match.cost;
  // Không khớp (không nên xảy ra): tính theo số đoạn thay vì mức cố định.
  return videoChunksOf(duration) * (resolution === '1080p' ? CHUNK_COST_1080 : CHUNK_COST_720);
}

/** Nhãn thời lượng cho bảng giá và giao diện. */
export function durationLabel(d: VideoDuration): string {
  const chunks = videoChunksOf(d);
  const secs = videoSecondsOf(d);
  return chunks === 1 ? `${secs} giây (1 đoạn Wan 2.2)` : `${secs} giây (Chuỗi ${chunks} đoạn)`;
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

export type VideoService = 'pika' | 'wan' | 'ltx';

/**
 * Pika H3 Flex xuất 768p cố định, LTX xuất khoảng 1 megapixel: cả hai được tính như 720p,
 * không tính theo 1080p dù người dùng có chọn gì. Wan giữ nguyên lựa chọn độ phân giải.
 */
export function billingResolution(
  service: VideoService,
  resolution: '720p' | '1080p'
): '720p' | '1080p' {
  return service === 'wan' ? resolution : '720p';
}

/** Dịch vụ có độ phân giải cố định (giao diện khóa lựa chọn 720p/1080p). */
export function hasFixedResolution(service: VideoService): boolean {
  return service !== 'wan';
}

/** Chi phí credit theo dịch vụ. Server và giao diện đều dùng hàm này. */
export function videoCreditCost(
  service: VideoService,
  duration: VideoDuration,
  resolution: '720p' | '1080p'
): number {
  return calculateVideoCreditCost(duration, billingResolution(service, resolution));
}

/**
 * Giá một ảnh (1 token). Đây là giá chính thức: mỗi ảnh được tạo thành công trừ 1 token.
 * Server, giao diện và worker VPS đều đọc giá này từ đây (VPS có bản sao trong lib/pricing.ts).
 */
export const IMAGE_CREDIT_COST = 1;
/**
 * Lookbook: CHẠY LOOKBOOK MIỄN PHÍ (phí cố định 0). Chỉ các node tạo ảnh và tạo video mới trừ token:
 * mỗi ảnh (bảng nhân vật, bảng góc mặt, flat-lay, look) 1 token; mỗi video 720p 5 giây 10 token, 10 giây 20 token.
 * Ảnh hoặc video lỗi được hoàn khi worker quyết toán. Worker VPS (lib/pricing.ts) phải giữ đúng các giá này.
 */
export const LOOKBOOK_RUN_FEE = 0;
/** Lookbook: mỗi ảnh (bảng, flat-lay, look) trừ IMAGE_CREDIT_COST. Ảnh lỗi được hoàn khi worker quyết toán. */
export function lookbookCreditCost(images: number): number {
  return images * IMAGE_CREDIT_COST;
}
/** Lookbook theo graph: tính theo số ảnh thực tế graph sẽ tạo (bảng, flat-lay, look). */
export function lookbookGraphCreditCost(generations: number): number {
  return generations * IMAGE_CREDIT_COST;
}
export function imageCreditCost(): number {
  return IMAGE_CREDIT_COST;
}

/** Giá một ảnh MiniMax H3 (4 MP, tối đa 8 ảnh tham chiếu). GIÁ TẠM, chưa được chủ sở hữu duyệt. */
export const MINIMAX_IMAGE_CREDIT_COST = 5;
/** Giá ảnh theo mô hình: MiniMax 5 credit, FLUX và Qwen 1 credit. */
export function imageCreditCostFor(service: 'flux' | 'qwen' | 'minimax' | undefined): number {
  return service === 'minimax' ? MINIMAX_IMAGE_CREDIT_COST : IMAGE_CREDIT_COST;
}

/** Nhãn cụm GPU hiển thị cho người dùng và lưu vào cột provider. */
export function providerLabel(service: VideoService): string {
  if (service === 'pika') return 'pika-h3-flex';
  if (service === 'ltx') return 'ltx-2.3-10eros';
  return 'wan2.2';
}

/**
 * Giá một bộ kịch bản (bible, dàn ý, các phần, storyboard). GIÁ TẠM, chưa được chủ sở hữu duyệt.
 */
export const SCRIPT_CREDIT_COST = 5;
export function scriptCreditCost(): number {
  return SCRIPT_CREDIT_COST;
}

/**
 * Giá một lượt Minimal Ads (ảnh + giọng VieNeu + phụ đề, dựng bằng FFmpeg, không dùng GPU).
 * GIÁ TẠM, chưa được chủ sở hữu duyệt.
 */
export const MINIMAL_ADS_CREDIT_COST = 2;

/** Dịch phụ đề video (admin, VPS). GIÁ TẠM, chưa được chủ sở hữu duyệt. */
export const VIDEO_TRANSLATE_CREDIT_COST = 1;
export function videoTranslateCreditCost(): number {
  return VIDEO_TRANSLATE_CREDIT_COST;
}
/** Nhãn cho job dịch phụ đề video. */
export function videoTranslateProviderLabel(): string {
  return 'qwen3-asr+qwen3.5-omni';
}
export function minimalAdsCreditCost(): number {
  return MINIMAL_ADS_CREDIT_COST;
}

/** Nhãn cho job Minimal Ads. */
export function minimalAdsProviderLabel(): string {
  return 'vieneu-ffmpeg';
}

/** Nhãn cho job kịch bản (Qwen3.5-Omni). */
export function scriptProviderLabel(): string {
  return 'qwen3.5-omni';
}

/** Nhãn cụm GPU cho job ảnh. */
export function imageProviderLabel(): string {
  return 'flux-3-klein';
}

/* ───────────── Dịch video (LocalSub) ───────────── */

/** 0.05 token mỗi giây video. Số giây được làm tròn lên thành giây nguyên trước khi tính. */
export const TRANSLATE_TOKENS_PER_SECOND = 0.05;
/** Video dài nhất được dịch trong một tác vụ (giây). Trên mức này phải chia nhỏ video. */
export const TRANSLATE_MAX_SECONDS = 60 * 60;

/**
 * Số token của một tác vụ dịch video: ceil(ceil(giây) × 0.05), tối thiểu 1 token.
 * Tính bằng số nguyên (×5 / 100) để tránh sai số dấu phẩy động.
 * Ví dụ: 20 giây = 1 token, 21 giây = 2 token, 60 giây = 3 token, 600 giây = 30 token.
 */
export function translateTokenCost(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new Error('INVALID_DURATION');
  }
  if (durationSeconds > TRANSLATE_MAX_SECONDS) {
    throw new Error('DURATION_TOO_LONG');
  }
  const seconds = Math.ceil(durationSeconds);
  return Math.max(1, Math.ceil((seconds * 5) / 100));
}

/* ───────────── Tạo nhạc (Artes 1.0 Music) ───────────── */

/** Tên model nhạc hiển thị cho người dùng. */
export const MUSIC_MODEL_NAME = 'Artes 1.0 Music';

export const MUSIC_MIN_SECONDS = 5;
export const MUSIC_MAX_SECONDS = 300;
/** Mỗi 30 giây (làm tròn lên) tốn 1 token, tối thiểu 1. GIÁ TẠM, chưa được chủ sở hữu duyệt. */
export const MUSIC_TOKENS_PER_30S = 1;
export function musicCreditCost(seconds: number): number {
  const s = Math.min(MUSIC_MAX_SECONDS, Math.max(MUSIC_MIN_SECONDS, Math.round(Number(seconds) || 60)));
  return Math.max(1, Math.ceil(s / 30) * MUSIC_TOKENS_PER_30S);
}
/** Nhãn provider cho job nhạc. */
export function musicProviderLabel(): string {
  return 'artes-1.0-music';
}

/* ───────────── Pixel hóa (job kind pixel) ───────────── */

/** Tải ảnh lên rồi pixel hóa, không gọi model vẽ. GIÁ TẠM, chưa được chủ sở hữu duyệt. */
export const PIXEL_UPLOAD_CREDIT_COST = 1;
/** Đổi kích thước/số màu trên khung gốc đã có. GIÁ TẠM, chưa được chủ sở hữu duyệt. */
export const PIXEL_REPROCESS_CREDIT_COST = 1;
export const PIXEL_MAX_ANIMATION_FRAMES = 8;

/** Số khung cần vẽ theo bố cục. */
export function pixelFrameCount(layout: 'single' | 'directions8' | 'animation' | undefined, frames?: number): number {
  if (layout === 'directions8') return 8;
  if (layout === 'animation') return Math.min(PIXEL_MAX_ANIMATION_FRAMES, Math.max(1, Math.floor(frames ?? 4)));
  return 1;
}

/** Chi phí job pixel: mỗi khung vẽ tốn giá ảnh tương ứng; tải lên và xử lý lại tốn giá cố định. */
export function pixelCreditCost(input: {
  mode: 'generate' | 'upload' | 'reprocess';
  layout?: 'single' | 'directions8' | 'animation';
  frames?: number;
  imageService?: 'flux' | 'minimax';
}): number {
  if (input.mode === 'upload') return PIXEL_UPLOAD_CREDIT_COST;
  if (input.mode === 'reprocess') return PIXEL_REPROCESS_CREDIT_COST;
  return pixelFrameCount(input.layout, input.frames) * imageCreditCostFor(input.imageService);
}

export function pixelProviderLabel(imageService?: 'flux' | 'minimax'): string {
  return imageService === 'minimax' ? 'minimax-h3-image' : imageProviderLabel();
}

/* ───────────── Giọng đọc VieNeu (job kind voice) ───────────── */

/** Mỗi 500 ký tự (làm tròn lên) tốn 1 token, tối thiểu 1. GIÁ TẠM, chưa được chủ sở hữu duyệt. */
export const VOICE_CHARS_PER_TOKEN = 500;
export const VOICE_MAX_CHARS = 1000;
export function voiceCreditCost(chars: number): number {
  const n = Math.min(VOICE_MAX_CHARS, Math.max(0, Math.floor(Number(chars) || 0)));
  return Math.max(1, Math.ceil(n / VOICE_CHARS_PER_TOKEN));
}
/** Nhãn provider cho job giọng đọc. */
export function voiceProviderLabel(): string {
  return 'vieneu-tts-v3-turbo';
}
