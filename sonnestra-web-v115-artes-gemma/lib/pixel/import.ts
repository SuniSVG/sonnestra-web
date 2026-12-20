/**
 * Nhập ảnh PNG/GIF/WebP làm asset. Chạy trong trình duyệt. Pixel được giữ nguyên RGBA, không ép bảng màu.
 * Asset nhập chỉ tồn tại trong phiên làm việc và không được lưu vào file .pixel.json.
 */
import type { PixelBuffer } from './types';
import type { PixelAsset } from './assets';

export const IMPORT_MAX_SIDE = 128;
export const IMPORT_ACCEPT = 'image/png,image/gif,image/webp';

export async function decodeImageFile(file: File): Promise<{ width: number; height: number; buf: PixelBuffer }> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('Không đọc được ảnh. Hãy chọn file PNG, GIF hoặc WebP.');
  }
  try {
    if (bmp.width < 1 || bmp.height < 1) throw new Error('Ảnh rỗng.');
    if (bmp.width > IMPORT_MAX_SIDE || bmp.height > IMPORT_MAX_SIDE) {
      throw new Error(`Ảnh quá lớn (${bmp.width}×${bmp.height}). Tối đa ${IMPORT_MAX_SIDE}×${IMPORT_MAX_SIDE} px.`);
    }
    const c = document.createElement('canvas');
    c.width = bmp.width;
    c.height = bmp.height;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ canvas 2D.');
    ctx.drawImage(bmp, 0, 0);
    const data = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
    return { width: bmp.width, height: bmp.height, buf: new Uint8ClampedArray(data) as PixelBuffer };
  } finally {
    bmp.close();
  }
}

export function importedAsset(id: string, fileName: string, width: number, height: number, buf: PixelBuffer): PixelAsset {
  const base = fileName.replace(/\.[^.]+$/, '').trim() || 'Asset';
  return {
    id,
    name: { vi: base, en: base },
    category: 'imported',
    license: 'do người dùng nhập, tự chịu trách nhiệm bản quyền',
    bitmap: { width, height, buf },
  };
}
