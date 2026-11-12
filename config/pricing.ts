export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  priceVnd: number;
  popular?: boolean;
  description: string;
  features: string[];
  kind: 'credits' | 'plan';
  validityDays?: number;
  maxConcurrent?: number;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: 'pack_trial',
    name: 'Dùng Thử',
    credits: 30,
    priceVnd: 49000,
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
    credits: 50,
    priceVnd: 59000,
    kind: 'credits',
    maxConcurrent: 1,
    description: 'Mua thêm linh hoạt khi cần nạp nhanh ít credit.',
    features: [
      '50 Credits sử dụng ngay',
      'Tạo 5 đoạn video 5s hoặc 2 video 10s',
      'Đầy đủ tỉ lệ 16:9, 9:16, 1:1',
      'Lưu trữ video trên máy chủ VPS tốc độ cao',
      'Không giới hạn thời gian hết hạn credit',
    ],
  },
  {
    id: 'pack_starter',
    name: 'Gói Khởi Đầu',
    credits: 100,
    priceVnd: 99000,
    kind: 'credits',
    maxConcurrent: 1,
    description: 'Thích hợp cho cá nhân làm quen với mô hình video Wan 2.2 và FLUX.',
    features: [
      '100 Credits sử dụng linh hoạt',
      'Tương đương 10 đoạn video 5s (720p)',
      'Hỗ trợ Text-to-Video & Image-to-Video',
      'Đầy đủ 3 tỉ lệ khung hình (16:9, 9:16, 1:1)',
      'Lưu trữ video 30 ngày trên máy chủ VPS tốc độ cao',
      'Hoàn credit tự động khi tác vụ lỗi',
    ],
  },
  {
    id: 'pack_creator',
    name: 'Gói Sáng Tạo',
    credits: 350,
    priceVnd: 299000,
    popular: true,
    kind: 'credits',
    maxConcurrent: 2,
    description: 'Dành cho nhà sáng tạo nội dung TikTok, Reels cần video chuẩn điện ảnh.',
    features: [
      '350 Credits (+16% tiết kiệm chi phí)',
      'Tạo tới 35 đoạn video 5s hoặc 17 video 10s',
      'Chạy đồng thời 2 tác vụ render',
      'Hỗ trợ chế độ chuỗi nối dài (Chain Long Video)',
      'Chất lượng Full HD 1080p sắc nét',
      'Lưu trữ video 30 ngày trên máy chủ VPS tốc độ cao',
      'Tải về trực tiếp MP4 không watermark',
    ],
  },
  {
    id: 'pack_agency',
    name: 'Gói Doanh Nghiệp',
    credits: 1000,
    priceVnd: 799000,
    kind: 'credits',
    maxConcurrent: 3,
    description: 'Tối ưu cho nhà bán hàng Shopee/Lazada và agency sản xuất quảng cáo hàng loạt.',
    features: [
      '1.000 Credits (+25% ưu đãi theo gói)',
      'Tạo tới 100 đoạn video 5s tiêu chuẩn',
      'Chạy đồng thời 3 tác vụ render',
      'Ưu tiên phân bổ trong pool GPU Wan 2.2',
      'Thời gian lưu trữ video mở rộng 90 ngày trên VPS',
      'Hỗ trợ xuất hóa đơn VAT theo yêu cầu',
      'Quyền thương mại hóa nội dung',
    ],
  },
  {
    id: 'pack_bulk',
    name: 'Gói Sản Xuất',
    credits: 3000,
    priceVnd: 1999000,
    kind: 'credits',
    maxConcurrent: 3,
    description: 'Giá mỗi credit thấp nhất, tối đa lợi nhuận cho sản xuất quy mô lớn.',
    features: [
      '3.000 Credits giá ưu đãi nhất',
      'Tương đương 300 đoạn video 5s tiêu chuẩn',
      'Chạy đồng thời 3 tác vụ render',
      'Kênh hỗ trợ kỹ thuật ưu tiên 24/7',
      'Lưu trữ video 180 ngày trên máy chủ VPS',
      'Phù hợp studio quảng cáo và dropshipping',
    ],
  },
  {
    id: 'pack_token_200',
    name: 'Token 200',
    credits: 200,
    priceVnd: 198000,
    kind: 'credits',
    maxConcurrent: 2,
    description: 'Mua thêm credit, không phí duy trì, không hết hạn.',
    features: ['200 Credits', 'Không phí duy trì', 'Không hết hạn'],
  },
  {
    id: 'pack_token_500',
    name: 'Token 500',
    credits: 500,
    priceVnd: 449000,
    kind: 'credits',
    maxConcurrent: 3,
    description: 'Mua thêm credit cho nhu cầu vừa, không phí duy trì, không hết hạn.',
    features: ['500 Credits', 'Không phí duy trì', 'Không hết hạn'],
  },
  {
    id: 'pack_token_1000',
    name: 'Token 1000',
    credits: 1000,
    priceVnd: 849000,
    kind: 'credits',
    maxConcurrent: 3,
    description: 'Mua thêm credit khối lượng lớn, không phí duy trì, không hết hạn.',
    features: ['1.000 Credits', 'Không phí duy trì', 'Không hết hạn'],
  },
  {
    id: 'plan_pro',
    name: 'Pro Tháng',
    credits: 400,
    priceVnd: 349000,
    kind: 'plan',
    validityDays: 30,
    maxConcurrent: 3,
    description: 'Gói tháng mở khóa giới hạn cao hơn: đồng thời 3 job, 400 credit, 30 ngày.',
    features: [
      '400 Credits cấp ngay trong kỳ',
      'Chạy đồng thời 3 tác vụ song song',
      'Thời hạn hiệu lực gói 30 ngày',
      'Hỗ trợ toàn bộ tính năng 1080p & Chain video',
      'Lưu trữ video 60 ngày trên VPS',
    ],
  },
  {
    id: 'plan_business',
    name: 'Business Tháng',
    credits: 1500,
    priceVnd: 1099000,
    kind: 'plan',
    validityDays: 30,
    maxConcurrent: 5,
    description: 'Gói tháng công suất cao: đồng thời 5 job, 1.500 credit, 30 ngày.',
    features: [
      '1.500 Credits mỗi kỳ',
      'Chạy đồng thời 5 tác vụ video cùng lúc',
      'Thời hạn hiệu lực gói 30 ngày',
      'Hàng đợi GPU chuyên biệt độ trễ thấp',
      'Lưu trữ video không giới hạn thời gian trên VPS',
      'Hỗ trợ xuất hóa đơn tài chính VAT',
    ],
  },
];

export interface CreditCostRule {
  duration: '5s' | '10s' | '15s';
  resolution: '720p' | '1080p';
  chunks: number; // Số đoạn Wan 2.2 (mỗi đoạn 5 giây)
  cost: number;
}

/**
 * Ma trận chi phí credit chuẩn theo kiến trúc Sonnestra:
 * Mỗi đoạn Wan 2.2 dài 5s (81 frames).
 * - 5s (1 đoạn): 720p = 10 cr, 1080p = 15 cr
 * - 10s (2 đoạn chain): 720p = 20 cr, 1080p = 30 cr
 * - 15s (3 đoạn chain): 720p = 30 cr, 1080p = 45 cr
 */
export const CREDIT_COST_MATRIX: CreditCostRule[] = [
  { duration: '5s', resolution: '720p', chunks: 1, cost: 10 },
  { duration: '5s', resolution: '1080p', chunks: 1, cost: 15 },
  { duration: '10s', resolution: '720p', chunks: 2, cost: 20 },
  { duration: '10s', resolution: '1080p', chunks: 2, cost: 30 },
  { duration: '15s', resolution: '720p', chunks: 3, cost: 30 },
  { duration: '15s', resolution: '1080p', chunks: 3, cost: 45 },
];

export function calculateVideoCreditCost(
  duration: '5s' | '10s' | '15s',
  resolution: '720p' | '1080p'
): number {
  const match = CREDIT_COST_MATRIX.find(
    (item) => item.duration === duration && item.resolution === resolution
  );
  return match ? match.cost : 10;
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
  duration: '5s' | '10s' | '15s',
  resolution: '720p' | '1080p'
): number {
  return calculateVideoCreditCost(duration, billingResolution(service, resolution));
}

/**
 * Giá một ảnh FLUX (credit). ĐÂY LÀ GIÁ TẠM, chưa được chủ sở hữu duyệt.
 * Chỉnh tại đây; server và giao diện đều đọc từ hàm này.
 */
export const IMAGE_CREDIT_COST = 2;
/** Lookbook: 1 bảng nhân vật + mỗi bộ đồ 1 ảnh. */
export function lookbookCreditCost(looks: number): number {
  return (looks + 1) * IMAGE_CREDIT_COST;
}
export function imageCreditCost(): number {
  return IMAGE_CREDIT_COST;
}

/** Nhãn cụm GPU hiển thị cho người dùng và lưu vào cột provider. */
export function providerLabel(service: VideoService): string {
  if (service === 'pika') return 'pika-h3-flex';
  if (service === 'ltx') return 'ltx-2.3-10eros';
  return 'wan2.2';
}

/**
 * Giá một lần nâng cấp prompt bằng Gemini (credit). GIÁ TẠM, chưa được chủ sở hữu duyệt.
 */
export const PROMPT_CREDIT_COST = 1;
export function promptCreditCost(): number {
  return PROMPT_CREDIT_COST;
}

/**
 * Giá một bộ kịch bản (bible, dàn ý, các phần, storyboard). GIÁ TẠM, chưa được chủ sở hữu duyệt.
 */
export const SCRIPT_CREDIT_COST = 5;
export function scriptCreditCost(): number {
  return SCRIPT_CREDIT_COST;
}

/** Nhãn cho job kịch bản. */
export function scriptProviderLabel(): string {
  return 'gemini-flash-lite';
}

/** Nhãn cho job prompt. */
export function promptProviderLabel(): string {
  return 'gemini-flash-lite';
}

/** Nhãn cụm GPU cho job ảnh. */
export function imageProviderLabel(): string {
  return 'flux-3-klein';
}
