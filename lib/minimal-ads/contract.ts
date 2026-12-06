/**
 * Hợp đồng dữ liệu của Minimal Ads, dùng chung giữa form, API và worker VPS.
 * Worker bên VPS có bản sao cùng cấu trúc trong engine/minimal-ads.ts. Hai bản phải đổi cùng nhau.
 */

export const MINIMAL_ASPECTS = ['9:16', '16:9', '1:1'] as const;

/**
 * Mẫu dựng. 'minimal': ảnh zoom chậm, phụ đề dưới hình.
 * 'split' (Tách đôi): nền ảnh mờ, khung ảnh bo gọn, chữ lớn; cụm trong *dấu sao* được tô xanh.
 */
export const MINIMAL_TEMPLATES = ['minimal', 'split'] as const;
export type MinimalTemplate = (typeof MINIMAL_TEMPLATES)[number];
export type MinimalAspect = (typeof MINIMAL_ASPECTS)[number];

/** Số cảnh tối đa. Mỗi cảnh là một câu đọc, một dòng phụ đề và một ảnh sản phẩm. */
export const MINIMAL_MAX_LINES = 6;
/** Độ dài tối đa của một câu (ký tự). Câu quá dài làm cảnh dài và phụ đề khó đọc. */
export const MINIMAL_MAX_LINE_CHARS = 160;

export interface MinimalAdsOptions {
  lines: string[];
  images: string[];
  aspectRatio: MinimalAspect;
  gender?: 'nu' | 'nam';
  subtitles: boolean;
  template?: MinimalTemplate;
  /** Logo thương hiệu (đường dẫn trong bucket reference-images). */
  logo?: string;
  /** Bảng CSV cho biểu đồ (văn bản thuần, tối đa 20KB). */
  data?: string;
  /** 'auto': AI quyết định biểu đồ khi có bảng. 'off': không vẽ biểu đồ. */
  charts?: 'auto' | 'off';
  /** true: ghép thêm một video dài. Mặc định false: chỉ xuất từng shot. */
  exportFull?: boolean;
}

/** Một mốc trên timeline. Giây tính từ đầu video. */
export interface MinimalTimelineItem {
  index: number;
  start: number;
  end: number;
  duration: number;
  line: string;
  image: string;
  voiceSeconds: number;
  kind?: 'text' | 'chart';
  chart?: { type: 'bar' | 'hbar'; title: string; column: string; labels: string[]; values: number[]; highlight?: number; unit?: string };
}

/** Một cảnh đã lưu riêng trên VPS. key là output_key để tạo link có chữ ký. */
export interface MinimalShotRef {
  index: number;
  key: string;
  duration: number;
}

export interface MinimalAdsResult {
  timeline: MinimalTimelineItem[];
  shots: MinimalShotRef[];
}

/**
 * Đọc result_text của job Minimal Ads. Trả về null nếu chưa có hoặc sai dạng,
 * để giao diện không bị vỡ khi job đang chạy hoặc đã lỗi.
 */
export function parseMinimalResult(resultText: string | null | undefined): MinimalAdsResult | null {
  if (!resultText) return null;
  let data: unknown;
  try {
    data = JSON.parse(resultText);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const o = data as Record<string, unknown>;
  if (!Array.isArray(o.timeline) || !Array.isArray(o.shots)) return null;
  const timeline = o.timeline.filter(
    (t): t is MinimalTimelineItem =>
      !!t && typeof t === 'object' && typeof (t as MinimalTimelineItem).duration === 'number' &&
      typeof (t as MinimalTimelineItem).start === 'number' && typeof (t as MinimalTimelineItem).line === 'string',
  );
  const shots = o.shots.filter(
    (s): s is MinimalShotRef =>
      !!s && typeof s === 'object' && typeof (s as MinimalShotRef).index === 'number' &&
      typeof (s as MinimalShotRef).key === 'string',
  );
  return { timeline, shots };
}

/** Tổng thời lượng video (giây), tính từ timeline. */
export function timelineTotal(timeline: MinimalTimelineItem[]): number {
  return timeline.reduce((sum, t) => sum + t.duration, 0);
}
