/**
 * Hợp đồng dữ liệu của Minimal Ads, dùng chung giữa form, API và worker VPS.
 * Worker bên VPS có bản sao cùng cấu trúc trong engine/minimal-ads.ts. Hai bản phải đổi cùng nhau.
 */

export const MINIMAL_ASPECTS = ['9:16', '16:9', '1:1'] as const;

/**
 * Mẫu dựng. 'minimal': ảnh zoom chậm, phụ đề dưới hình.
 * 'split' (Tách đôi): nền ảnh mờ, khung ảnh bo gọn, chữ lớn; cụm trong *dấu sao* được tô xanh.
 */
export const MINIMAL_TEMPLATES = ['minimal', 'split', 'phone'] as const;

/**
 * Thư viện shot mẫu (47 shot + 'auto'). Sinh từ engine/shot-presets.ts trên VPS: đừng sửa tay, sửa bên VPS rồi sinh lại.
 * 'auto': VPS chọn theo vai trò của từng shot (xem docs/SHOT-LIBRARY.md trên VPS).
 */
export const MINIMAL_MOTIONS = [
  'auto',
  'push_in',
  'punch_in',
  'pull_out',
  'pan_left',
  'pan_right',
  'detail_push',
  'hold',
  'tilt_up',
  'tilt_down',
  'diagonal_rise',
  'diagonal_fall',
  'orbit_lite',
  'handheld_drift',
  'rise_from_base',
  'macro_label',
  'reveal_wide',
  'corner_ken_burns',
  'left_third_push',
  'right_third_reveal',
  'ease_in_close',
  'hook_snap',
  'slow_breath',
  'dolly_in_steady',
  'dolly_out_steady',
  'tight_pulse',
  'soft_settle',
  'fast_end_push',
  'drift_up_left',
  'drift_down_right',
  'sweep_left_slow',
  'sweep_right_slow',
  'vertical_rise_long',
  'vertical_drop_long',
  'swipe_left',
  'swipe_right',
  'jitter_tight',
  'spiral_in',
  'top_corner_reveal',
  'bottom_corner_reveal',
  'corner_zoom_out',
  'macro_drift',
  'center_breath_out',
  'slow_pulse',
  'zoom_pop',
  'wobble_settle',
  'pulse_end_hold',
  'hold_then_push',
] as const;
export type MinimalMotion = (typeof MINIMAL_MOTIONS)[number];

export const MOTION_NAME: Record<MinimalMotion, { vi: string; en: string; category: string; hint: { vi: string; en: string } }> = {
  auto: { vi: 'Tự động', en: 'Auto', category: 'Tự động', hint: { vi: 'Đầu nhấn mạnh, cuối đẩy vào, giữa luân phiên.', en: 'Opens punchy, closes slow, middle alternates.' } },
  'push_in': { vi: 'Đẩy vào chậm', en: 'Slow push-in', category: 'Cơ bản', hint: { vi: 'Giới thiệu sản phẩm, cảnh kết', en: 'Introduces the product and closes the ad' } },
  'punch_in': { vi: 'Nhấn mạnh', en: 'Punch-in', category: 'Nhịp & cảm xúc', hint: { vi: 'Cảnh mở đầu, giữ người xem trong 2 giây đầu', en: 'Opening shot that holds attention in the first two seconds' } },
  'pull_out': { vi: 'Kéo ra', en: 'Pull-out', category: 'Khung & nhấn', hint: { vi: 'Hé lộ cả sản phẩm sau cảnh cận', en: 'Reveals the whole product after a close-up' } },
  'pan_left': { vi: 'Lia trái', en: 'Pan left', category: 'Máy quay', hint: { vi: 'Cảnh giữa, ảnh rộng hoặc nhiều sản phẩm', en: 'Middle shots, wide images or several products' } },
  'pan_right': { vi: 'Lia phải', en: 'Pan right', category: 'Máy quay', hint: { vi: 'Cảnh giữa, ảnh rộng hoặc nhiều sản phẩm', en: 'Middle shots, wide images or several products' } },
  'detail_push': { vi: 'Cận chi tiết', en: 'Detail push', category: 'Khung & nhấn', hint: { vi: 'Nhấn chất liệu, nhãn, đường nét', en: 'Highlights texture, labels and fine details' } },
  'hold': { vi: 'Giữ hình', en: 'Hold', category: 'Cơ bản', hint: { vi: 'Câu cần đọc kỹ, cảnh có biểu đồ', en: 'Lines that need time to read, or shots with a chart' } },
  'tilt_up': { vi: 'Nghiêng lên', en: 'Tilt up', category: 'Máy quay', hint: { vi: 'Chai lọ cao, sản phẩm có chiều dọc rõ', en: 'Tall bottles or products with a clear vertical shape' } },
  'tilt_down': { vi: 'Nghiêng xuống', en: 'Tilt down', category: 'Máy quay', hint: { vi: 'Đi từ đỉnh sản phẩm xuống nhãn', en: 'Moves from the top of the product down to the label' } },
  'diagonal_rise': { vi: 'Chéo lên phải', en: 'Diagonal rise', category: 'Máy quay', hint: { vi: 'Cảnh năng động, nhịp đi lên', en: 'Energetic shot, moving up' } },
  'diagonal_fall': { vi: 'Chéo xuống trái', en: 'Diagonal fall', category: 'Máy quay', hint: { vi: 'Cảnh chuyển, dẫn mắt xuống góc', en: 'Transition shot, leading the eye to a corner' } },
  'orbit_lite': { vi: 'Quỹ đạo nhẹ', en: 'Light orbit', category: 'Máy quay', hint: { vi: 'Sản phẩm xoay nhẹ quanh trục, cảm giác 3D', en: 'Subtle turn around the product, a 3D feel' } },
  'handheld_drift': { vi: 'Cầm tay nhẹ', en: 'Handheld drift', category: 'Máy quay', hint: { vi: 'Cảm giác quay tay, tự nhiên cho cảnh đời thường', en: 'Hand-held feel, natural for everyday scenes' } },
  'rise_from_base': { vi: 'Kéo lên từ đáy', en: 'Rise from base', category: 'Máy quay', hint: { vi: 'Mở cảnh từ đế sản phẩm, đưa mắt lên', en: 'Opens from the base of the product and lifts the eye' } },
  'macro_label': { vi: 'Cận nhãn', en: 'Label macro', category: 'Khung & nhấn', hint: { vi: 'Đọc nhãn, thành phần, thông số', en: 'Reading the label, ingredients or specifications' } },
  'reveal_wide': { vi: 'Lộ toàn cảnh', en: 'Wide reveal', category: 'Khung & nhấn', hint: { vi: 'Mở cảnh từ chi tiết, lộ cả bối cảnh', en: 'Opens from a detail to the full scene' } },
  'corner_ken_burns': { vi: 'Góc chéo', en: 'Corner Ken Burns', category: 'Khung & nhấn', hint: { vi: 'Ảnh nền rộng, dẫn về một góc', en: 'Wide background image, drifting toward one corner' } },
  'left_third_push': { vi: 'Đẩy lệch trái', en: 'Left-third push', category: 'Khung & nhấn', hint: { vi: 'Sản phẩm đặt theo quy tắc một phần ba bên trái', en: 'Product placed on the left third (rule of thirds)' } },
  'right_third_reveal': { vi: 'Hé lộ phải', en: 'Right-third reveal', category: 'Khung & nhấn', hint: { vi: 'Hé lộ sản phẩm từ phía bên phải', en: 'Reveals the product from the right side' } },
  'ease_in_close': { vi: 'Bước vào', en: 'Ease-in close', category: 'Khung & nhấn', hint: { vi: 'Tiến dần vào, tạo cảm giác tò mò', en: 'Slowly moves in, building curiosity' } },
  'hook_snap': { vi: 'Chớp nhoáng', en: 'Snap reveal', category: 'Nhịp & cảm xúc', hint: { vi: 'Cảnh mở đầu cần nhịp nhanh, dứt khoát', en: 'Opening shot that needs a fast, decisive rhythm' } },
  'slow_breath': { vi: 'Thở chậm', en: 'Slow breath', category: 'Nhịp & cảm xúc', hint: { vi: 'Cảnh cảm xúc, sản phẩm đẹp cần thời gian ngắm', en: 'Emotional shot, time to admire the product' } },
  'dolly_in_steady': { vi: 'Đẩy đều', en: 'Steady dolly in', category: 'Nhịp & cảm xúc', hint: { vi: 'Đẩy vào đều, mạnh hơn Đẩy vào chậm', en: 'Steady push-in, stronger than Slow push-in' } },
  'dolly_out_steady': { vi: 'Kéo đều', en: 'Steady dolly out', category: 'Nhịp & cảm xúc', hint: { vi: 'Lùi ra đều, kết thúc một ý', en: 'Steady pull-back, closes one idea' } },
  'tight_pulse': { vi: 'Cận nhịp thở', en: 'Tight pulse', category: 'Nhịp & cảm xúc', hint: { vi: 'Giữ sát sản phẩm, nhịp đập nhẹ như đang thở', en: 'Stays close to the product with a soft breathing pulse' } },
  'soft_settle': { vi: 'Lắng lại', en: 'Soft settle', category: 'Nhịp & cảm xúc', hint: { vi: 'Cảnh kết, hạ nhịp dần', en: 'Closing shot, slowing down gradually' } },
  'fast_end_push': { vi: 'Kết nhanh', en: 'Fast end push', category: 'Nhịp & cảm xúc', hint: { vi: 'Cảnh cuối dồn lực, kêu gọi hành động', en: 'Final shot with a burst of energy, calls to action' } },
  'drift_up_left': { vi: 'Trôi lên trái', en: 'Drift up-left', category: 'Máy quay', hint: { vi: 'Cảnh nhẹ, dẫn mắt từ góc dưới phải lên góc trên trái', en: 'Gentle shot leading the eye from bottom-right to top-left' } },
  'drift_down_right': { vi: 'Trôi xuống phải', en: 'Drift down-right', category: 'Máy quay', hint: { vi: 'Cảnh nhẹ, dẫn mắt từ góc trên trái xuống phải', en: 'Gentle shot leading the eye from top-left to bottom-right' } },
  'sweep_left_slow': { vi: 'Quét trái chậm', en: 'Slow sweep left', category: 'Máy quay', hint: { vi: 'Ảnh rộng cần lướt qua chậm, đọc được từng chi tiết', en: 'Wide image swept slowly so each detail can be read' } },
  'sweep_right_slow': { vi: 'Quét phải chậm', en: 'Slow sweep right', category: 'Máy quay', hint: { vi: 'Ảnh rộng cần lướt qua chậm, đọc được từng chi tiết', en: 'Wide image swept slowly so each detail can be read' } },
  'vertical_rise_long': { vi: 'Trượt lên dài', en: 'Long rise', category: 'Máy quay', hint: { vi: 'Sản phẩm rất cao, trượt từ đế lên tận đỉnh', en: 'Very tall product, travelling from base to top' } },
  'vertical_drop_long': { vi: 'Trượt xuống dài', en: 'Long drop', category: 'Máy quay', hint: { vi: 'Sản phẩm rất cao, trượt từ đỉnh xuống tận đế', en: 'Very tall product, travelling from top to base' } },
  'swipe_left': { vi: 'Quét nhanh trái', en: 'Quick swipe left', category: 'Máy quay', hint: { vi: 'Chuyển cảnh nhanh, lướt sang trái rồi chậm dần', en: 'Quick transition sweeping left, then slowing down' } },
  'swipe_right': { vi: 'Quét nhanh phải', en: 'Quick swipe right', category: 'Máy quay', hint: { vi: 'Chuyển cảnh nhanh, lướt sang phải rồi chậm dần', en: 'Quick transition sweeping right, then slowing down' } },
  'jitter_tight': { vi: 'Rung nhẹ sát', en: 'Tight handheld jitter', category: 'Máy quay', hint: { vi: 'Cảnh sát sản phẩm, cảm giác quay tay gần', en: 'Close framing with a close handheld feel' } },
  'spiral_in': { vi: 'Tiến vào chéo', en: 'Diagonal push-in', category: 'Khung & nhấn', hint: { vi: 'Tiến vào theo đường chéo, mở ra một điểm nhấn', en: 'Pushes in along a diagonal toward a focal point' } },
  'top_corner_reveal': { vi: 'Hé lộ góc trên', en: 'Top-corner reveal', category: 'Khung & nhấn', hint: { vi: 'Mở từ góc trên, lộ dần sản phẩm ra giữa khung', en: 'Opens from the top corner and brings the product to the center' } },
  'bottom_corner_reveal': { vi: 'Hé lộ góc dưới', en: 'Bottom-corner reveal', category: 'Khung & nhấn', hint: { vi: 'Mở từ góc dưới, lộ dần sản phẩm ra giữa khung', en: 'Opens from the bottom corner and brings the product to the center' } },
  'corner_zoom_out': { vi: 'Lùi về góc', en: 'Zoom out to corner', category: 'Khung & nhấn', hint: { vi: 'Lùi ra và dừng ở một góc, dành chỗ cho chữ', en: 'Pulls back and settles in a corner, leaving room for text' } },
  'macro_drift': { vi: 'Cận trôi', en: 'Macro drift', category: 'Khung & nhấn', hint: { vi: 'Cận sát bề mặt, trôi nhẹ qua chất liệu', en: 'Tight close-up drifting slowly over the texture' } },
  'center_breath_out': { vi: 'Thở ra', en: 'Breath out', category: 'Nhịp & cảm xúc', hint: { vi: 'Lùi nhẹ như hơi thở ra, cảnh cảm xúc', en: 'Gentle pull-back like a breath out, for emotional moments' } },
  'slow_pulse': { vi: 'Nhịp thở chậm', en: 'Slow pulse', category: 'Nhịp & cảm xúc', hint: { vi: 'Nhịp phóng nhẹ và chậm, giữ cảnh sống động mà không gấp', en: 'Soft, slow pulse that keeps the frame alive without rushing' } },
  'zoom_pop': { vi: 'Bật zoom', en: 'Zoom pop', category: 'Nhịp & cảm xúc', hint: { vi: 'Bật lên nhanh rồi chậm dần, nhấn một ý mới', en: 'Pops in quickly then slows, marking a new idea' } },
  'wobble_settle': { vi: 'Rung rồi lắng', en: 'Wobble and settle', category: 'Nhịp & cảm xúc', hint: { vi: 'Rung nhẹ khi vào, rồi lắng dần về yên tĩnh', en: 'Light shake on entry, then settles into stillness' } },
  'pulse_end_hold': { vi: 'Nhịp kết', en: 'Closing pulse', category: 'Nhịp & cảm xúc', hint: { vi: 'Lùi nhẹ rồi nhịp đập chậm, kết một ý trước khi chuyển', en: 'Gentle zoom with a slow beat, ending an idea before the cut' } },
  'hold_then_push': { vi: 'Đứng rồi đẩy', en: 'Hold then push', category: 'Cơ bản', hint: { vi: 'Cảnh đầu cần thở, sau đó đẩy vào dần', en: 'Lets the frame breathe first, then pushes in gradually' } },
};

/** Nhóm để hiển thị trong ô chọn chuyển động. */
export const MOTION_GROUPS: ReadonlyArray<{ category: string; categoryEn: string; ids: readonly MinimalMotion[] }> = [
  { category: 'Tự động', categoryEn: 'Auto', ids: ['auto'] },
  { category: 'Cơ bản', categoryEn: 'Basics', ids: ['push_in', 'hold', 'hold_then_push'] },
  { category: 'Máy quay', categoryEn: 'Camera', ids: ['pan_left', 'pan_right', 'tilt_up', 'tilt_down', 'diagonal_rise', 'diagonal_fall', 'orbit_lite', 'handheld_drift', 'rise_from_base', 'drift_up_left', 'drift_down_right', 'sweep_left_slow', 'sweep_right_slow', 'vertical_rise_long', 'vertical_drop_long', 'swipe_left', 'swipe_right', 'jitter_tight'] },
  { category: 'Khung & nhấn', categoryEn: 'Framing', ids: ['pull_out', 'detail_push', 'macro_label', 'reveal_wide', 'corner_ken_burns', 'left_third_push', 'right_third_reveal', 'ease_in_close', 'spiral_in', 'top_corner_reveal', 'bottom_corner_reveal', 'corner_zoom_out', 'macro_drift'] },
  { category: 'Nhịp & cảm xúc', categoryEn: 'Rhythm & mood', ids: ['punch_in', 'hook_snap', 'slow_breath', 'dolly_in_steady', 'dolly_out_steady', 'tight_pulse', 'soft_settle', 'fast_end_push', 'center_breath_out', 'slow_pulse', 'zoom_pop', 'wobble_settle', 'pulse_end_hold'] },
];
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
  /** Tên giọng VieNeu (25 giọng trong public/vieneu/voices.json). Bỏ trống: dùng giọng mặc định. */
  voice?: string;
  /** Chỉ còn đọc được với job cũ, trước khi chọn giọng theo tên. */
  gender?: 'nu' | 'nam';
  subtitles: boolean;
  template?: MinimalTemplate;
  /** Chuyển động shot. Bỏ trống: 'auto'. */
  motion?: MinimalMotion;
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
