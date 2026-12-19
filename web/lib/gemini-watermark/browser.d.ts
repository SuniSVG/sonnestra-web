/** Kiểu tối thiểu cho engine JS đã port. Xem LICENSE và README.md trong thư mục này. */

export interface WatermarkMeta {
    /** false khi engine không tìm thấy watermark Gemini và giữ nguyên ảnh. */
    applied?: boolean;
    skipReason?: string;
    [key: string]: unknown;
}

export type WatermarkCanvas = (HTMLCanvasElement | OffscreenCanvas) & {
    __watermarkMeta?: WatermarkMeta;
};

export interface RemoveWatermarkOptions {
    adaptiveMode?: unknown;
    debugTimings?: boolean;
}

export class WatermarkEngine {
    static create(): Promise<WatermarkEngine>;
    removeWatermarkFromImage(
        image: CanvasImageSource,
        options?: RemoveWatermarkOptions
    ): Promise<WatermarkCanvas>;
}

export function createWatermarkEngine(): Promise<WatermarkEngine>;
