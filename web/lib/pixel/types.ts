/**
 * Pixel Forge: kiểu dữ liệu và giới hạn dùng chung.
 * Toàn bộ điểm ảnh lưu dạng RGBA 8-bit, không nén, nên giới hạn kích thước và số khung phải đủ thấp
 * để một dự án không chiếm quá nhiều bộ nhớ trình duyệt (xem `estimateMemoryBytes` trong document.ts).
 */

/** Bộ đệm điểm ảnh của một ô (layer x frame). Luôn là Uint8ClampedArray có ArrayBuffer thật để dùng được với ImageData. */
export type PixelBuffer = Uint8ClampedArray<ArrayBuffer>;

/** Màu RGBA, mỗi kênh 0-255. */
export type Rgba = readonly [number, number, number, number];

export const PIXEL_MIN_SIZE = 4;
export const PIXEL_MAX_SIZE = 256;
/** Các kích thước hay dùng, hiện làm nút chọn nhanh. Người dùng vẫn nhập được kích thước bất kỳ trong khoảng min-max. */
export const PIXEL_SIZE_PRESETS = [16, 24, 32, 48, 64, 128] as const;

export const PIXEL_MAX_LAYERS = 12;
export const PIXEL_MAX_FRAMES = 64;
export const PIXEL_MIN_DURATION_MS = 20;
export const PIXEL_MAX_DURATION_MS = 5000;
export const PIXEL_DEFAULT_DURATION_MS = 100;
export const PIXEL_MAX_PALETTE = 64;
export const PIXEL_HISTORY_LIMIT = 60;

/** Bảng màu khởi đầu: 16 màu trung tính và sắc độ cơ bản, người dùng có thể thêm hoặc bớt. */
export const PIXEL_DEFAULT_PALETTE: readonly string[] = [
  '#000000', '#FFFFFF', '#6B6F80', '#C7CAD6',
  '#7A2E2E', '#E0463C', '#F59E0B', '#FDE68A',
  '#3F7D3A', '#7BD36A', '#1F5E8C', '#4FA3E0',
  '#5B3A8C', '#B38AE6', '#8A4B2B', '#F2B38A',
];

export type PixelTool = 'pencil' | 'eraser' | 'fill' | 'line' | 'rect' | 'picker';

export interface PixelLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  /** 0 đến 1. */
  opacity: number;
}

export interface PixelFrame {
  id: string;
  /** Thời lượng khung, đơn vị mili giây. */
  duration: number;
}

/**
 * Tài liệu pixel. Chỉ có kiểu dữ liệu, không có phương thức: mọi thay đổi đi qua các hàm trong document.ts
 * và trả về đối tượng mới, nên lịch sử undo chỉ cần giữ tham chiếu cũ.
 */
export interface PixelDocument {
  name: string;
  width: number;
  height: number;
  palette: string[];
  /** Thứ tự từ dưới lên trên: layers[0] nằm dưới cùng. */
  layers: PixelLayer[];
  /** Thứ tự từ trái sang phải theo dòng thời gian. */
  frames: PixelFrame[];
  /**
   * Ô (cel) theo khóa `${frameId}|${layerId}`. Ô không có trong bảng nghĩa là trong suốt hoàn toàn.
   * Các buffer dùng chung giữa các phiên bản dựng lại được, nên mọi thao tác ghi phải sao chép trước (copy-on-write).
   */
  cels: Record<string, PixelBuffer>;
}
