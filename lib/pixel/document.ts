/**
 * Thao tác trên tài liệu pixel. Mọi hàm nhận tài liệu cũ và trả về tài liệu mới (không sửa tại chỗ),
 * để lịch sử undo chỉ cần giữ các tham chiếu. Các buffer không được đổi sau khi đã gắn vào tài liệu.
 */
import {
  PIXEL_DEFAULT_DURATION_MS,
  PIXEL_DEFAULT_PALETTE,
  PIXEL_MAX_DURATION_MS,
  PIXEL_MAX_FRAMES,
  PIXEL_MAX_LAYERS,
  PIXEL_MAX_PALETTE,
  PIXEL_MAX_SIZE,
  PIXEL_MIN_DURATION_MS,
  PIXEL_MIN_SIZE,
  type PixelBuffer,
  type PixelDocument,
  type PixelFrame,
  type PixelLayer,
} from './types';
import { createBuffer, resizeBuffer, compositeLayers, type CompositeInput } from './raster';

export type ResizeAnchor = 'tl' | 'center';

let idCounter = 0;
/** Mã định danh ngắn, duy nhất trong phiên làm việc. Không dùng cho bảo mật. */
export function newId(prefix: string): string {
  idCounter++;
  return `${prefix}${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function isValidSize(w: number, h: number): boolean {
  return Number.isInteger(w) && Number.isInteger(h)
    && w >= PIXEL_MIN_SIZE && w <= PIXEL_MAX_SIZE
    && h >= PIXEL_MIN_SIZE && h <= PIXEL_MAX_SIZE;
}

export function clampDuration(ms: number): number {
  if (!Number.isFinite(ms)) return PIXEL_DEFAULT_DURATION_MS;
  return Math.round(Math.min(PIXEL_MAX_DURATION_MS, Math.max(PIXEL_MIN_DURATION_MS, ms)));
}

export function celKey(frameId: string, layerId: string): string {
  return `${frameId}|${layerId}`;
}

export interface CreateDocumentOptions {
  width: number;
  height: number;
  name?: string;
}

export function createDocument(opts: CreateDocumentOptions): PixelDocument {
  if (!isValidSize(opts.width, opts.height)) {
    throw new Error(`Kích thước không hợp lệ: ${opts.width}x${opts.height}`);
  }
  const layer: PixelLayer = { id: newId('L'), name: 'Lớp 1', visible: true, locked: false, opacity: 1 };
  const frame: PixelFrame = { id: newId('F'), duration: PIXEL_DEFAULT_DURATION_MS };
  return {
    name: opts.name?.trim() || 'Dự án chưa đặt tên',
    width: opts.width,
    height: opts.height,
    palette: [...PIXEL_DEFAULT_PALETTE],
    layers: [layer],
    frames: [frame],
    cels: {},
  };
}

export function getCel(doc: PixelDocument, frameId: string, layerId: string): PixelBuffer | undefined {
  return doc.cels[celKey(frameId, layerId)];
}

/** Bản sao có thể sửa của một ô. Ô chưa có dữ liệu thì trả về bộ đệm trong suốt mới. */
export function cloneCel(doc: PixelDocument, frameId: string, layerId: string): PixelBuffer {
  const existing = getCel(doc, frameId, layerId);
  return existing ? (existing.slice() as PixelBuffer) : createBuffer(doc.width, doc.height);
}

export function setCel(doc: PixelDocument, frameId: string, layerId: string, buf: PixelBuffer): PixelDocument {
  if (buf.length !== doc.width * doc.height * 4) throw new Error('Kích thước bộ đệm không khớp tài liệu');
  return { ...doc, cels: { ...doc.cels, [celKey(frameId, layerId)]: buf } };
}

/** Thêm lớp mới ở trên cùng. Trả về tài liệu cũ nếu đã đạt giới hạn. */
export function addLayer(doc: PixelDocument, name?: string): PixelDocument {
  if (doc.layers.length >= PIXEL_MAX_LAYERS) return doc;
  const layer: PixelLayer = {
    id: newId('L'),
    name: name?.trim() || `Lớp ${doc.layers.length + 1}`,
    visible: true,
    locked: false,
    opacity: 1,
  };
  return { ...doc, layers: [...doc.layers, layer] };
}

/** Xóa lớp và toàn bộ ô của nó. Luôn giữ ít nhất một lớp. */
export function removeLayer(doc: PixelDocument, layerId: string): PixelDocument {
  if (doc.layers.length <= 1) return doc;
  const cels: Record<string, PixelBuffer> = {};
  for (const [key, buf] of Object.entries(doc.cels)) {
    if (!key.endsWith(`|${layerId}`)) cels[key] = buf;
  }
  return { ...doc, layers: doc.layers.filter((l) => l.id !== layerId), cels };
}

export function updateLayer(doc: PixelDocument, layerId: string, patch: Partial<Omit<PixelLayer, 'id'>>): PixelDocument {
  const layers = doc.layers.map((l) => {
    if (l.id !== layerId) return l;
    const opacity = patch.opacity === undefined ? l.opacity : Math.min(1, Math.max(0, patch.opacity));
    const name = patch.name === undefined ? l.name : patch.name.trim() || l.name;
    return { ...l, ...patch, opacity, name };
  });
  return { ...doc, layers };
}

/** Di chuyển lớp lên (delta -1 xét về phía trên) hoặc xuống (+1). Dùng delta để khớp với danh sách hiển thị. */
export function moveLayer(doc: PixelDocument, layerId: string, delta: -1 | 1): PixelDocument {
  const i = doc.layers.findIndex((l) => l.id === layerId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= doc.layers.length) return doc;
  const layers = doc.layers.slice();
  [layers[i], layers[j]] = [layers[j], layers[i]];
  return { ...doc, layers };
}

/** Thêm khung sau khung `afterFrameId`. Nếu `duplicateFrom` được cho thì sao chép nội dung. */
export function addFrame(doc: PixelDocument, afterFrameId: string | null, duplicateFrom?: string): { doc: PixelDocument; frameId: string } {
  if (doc.frames.length >= PIXEL_MAX_FRAMES) return { doc, frameId: '' };
  const src = duplicateFrom ? doc.frames.find((f) => f.id === duplicateFrom) : undefined;
  const frame: PixelFrame = { id: newId('F'), duration: src?.duration ?? PIXEL_DEFAULT_DURATION_MS };
  const at = afterFrameId ? doc.frames.findIndex((f) => f.id === afterFrameId) + 1 : doc.frames.length;
  const frames = doc.frames.slice();
  frames.splice(at, 0, frame);
  const cels = { ...doc.cels };
  if (src) {
    // Ô được chia sẻ buffer với khung gốc. An toàn vì mọi thao tác ghi đều sao chép trước.
    for (const layer of doc.layers) {
      const buf = getCel(doc, src.id, layer.id);
      if (buf) cels[celKey(frame.id, layer.id)] = buf;
    }
  }
  return { doc: { ...doc, frames, cels }, frameId: frame.id };
}

/** Xóa khung và các ô của nó. Luôn giữ ít nhất một khung. */
export function removeFrame(doc: PixelDocument, frameId: string): PixelDocument {
  if (doc.frames.length <= 1) return doc;
  const cels: Record<string, PixelBuffer> = {};
  for (const [key, buf] of Object.entries(doc.cels)) {
    if (!key.startsWith(`${frameId}|`)) cels[key] = buf;
  }
  return { ...doc, frames: doc.frames.filter((f) => f.id !== frameId), cels };
}

export function moveFrame(doc: PixelDocument, frameId: string, delta: -1 | 1): PixelDocument {
  const i = doc.frames.findIndex((f) => f.id === frameId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= doc.frames.length) return doc;
  const frames = doc.frames.slice();
  [frames[i], frames[j]] = [frames[j], frames[i]];
  return { ...doc, frames };
}

export function setFrameDuration(doc: PixelDocument, frameId: string, ms: number): PixelDocument {
  const d = clampDuration(ms);
  return { ...doc, frames: doc.frames.map((f) => (f.id === frameId ? { ...f, duration: d } : f)) };
}

/**
 * Đổi kích thước canvas. Nội dung giữ nguyên vị trí theo neo: 'tl' giữ góc trên trái,
 * 'center' giữ phần giữa. Phần ngoài khung mới bị cắt, không có cảnh báo.
 */
export function resizeDocument(doc: PixelDocument, width: number, height: number, anchor: ResizeAnchor): PixelDocument {
  if (!isValidSize(width, height)) throw new Error(`Kích thước không hợp lệ: ${width}x${height}`);
  const offX = anchor === 'center' ? Math.floor((width - doc.width) / 2) : 0;
  const offY = anchor === 'center' ? Math.floor((height - doc.height) / 2) : 0;
  const cels: Record<string, PixelBuffer> = {};
  for (const [key, buf] of Object.entries(doc.cels)) {
    cels[key] = resizeBuffer(buf, doc.width, doc.height, width, height, offX, offY);
  }
  return { ...doc, width, height, cels };
}

/** Ảnh ghép của một khung, có tính lớp ẩn và độ mờ. `override` thay nội dung một ô (dùng khi đang kéo nét vẽ). */
export function compositeFrame(
  doc: PixelDocument,
  frameId: string,
  override?: { layerId: string; buf: PixelBuffer },
): PixelBuffer {
  const inputs: CompositeInput[] = [];
  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    const buf = override && override.layerId === layer.id ? override.buf : getCel(doc, frameId, layer.id);
    if (!buf) continue;
    inputs.push({ buf, opacity: layer.opacity });
  }
  return compositeLayers(doc.width, doc.height, inputs);
}

/** Ước lượng bộ nhớ điểm ảnh của tài liệu, tính theo byte. Dùng để cảnh báo khi dự án quá lớn. */
export function estimateMemoryBytes(doc: PixelDocument): number {
  let total = 0;
  for (const buf of Object.values(doc.cels)) total += buf.byteLength;
  return total;
}
