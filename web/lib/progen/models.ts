/**
 * Model video hiển thị cho người dùng. Chỉ có hai model: Artes 1.0 (Omni) và Artes 1.0 Lite (Veo 3.1 Lite).
 * Khóa là id gửi xuống cầu nối Flow, nhãn là tên hiển thị. Server cũng chỉ nhận các id này.
 */
export const VIDEO_MODELS: Record<string, string> = {
  'omni-flash': 'Artes 1.0',
  'veo-3.1-lite': 'Artes 1.0 Lite',
};

export const VIDEO_MODEL_IDS = Object.keys(VIDEO_MODELS);
