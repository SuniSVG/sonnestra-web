/*
 * Wrapper trình duyệt cho engine xóa watermark Gemini.
 * Nguồn: gemini-watermark-remover (MIT, GargantuaX), tương ứng src/sdk/browser.js của repo.
 * Toàn bộ xử lý chạy trên máy người dùng bằng canvas, không gửi ảnh đi đâu.
 */
import { WatermarkEngine } from './core/watermarkEngine.js';

export { WatermarkEngine };

export async function createWatermarkEngine() {
    return WatermarkEngine.create();
}
