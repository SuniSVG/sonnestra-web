/**
 * Bộ mã hóa GIF89a cho chuỗi khung pixel. Không phụ thuộc thư viện ngoài, chạy được trong trình duyệt và Node.
 *
 * - Bảng màu: nếu ảnh có ≤255 màu khác nhau thì dùng đúng các màu đó. Nếu nhiều hơn, dùng lưới màu 6×6×6
 *   (216 màu) để lượng tử hóa, nên màu có thể lệch so với gốc.
 * - Trong suốt: pixel có alpha < 128 dùng một chỉ số riêng và được khai báo là trong suốt.
 * - Mỗi khung là ảnh đầy đủ, disposal = khôi phục nền, nên khung không kéo theo vết của khung trước.
 * - Thời lượng làm tròn xuống theo đơn vị 10 ms của GIF (tối thiểu 20 ms để trình duyệt không ép về 100 ms).
 */

export interface GifFrame {
  /** RGBA, kích thước width×height của GifOptions (trước khi phóng to). */
  buf: Uint8ClampedArray;
  duration: number;
}

export interface GifOptions {
  width: number;
  height: number;
  /** Số nguyên 1 đến 16. Phóng to nearest-neighbor trước khi mã hóa. */
  scale?: number;
  /** 0 là lặp vô hạn. */
  loop?: number;
}

const MAX_CODE = 4095;

/** Bộ mã hóa GIF dùng bit ghi theo thứ tự thấp trước. */
class BitWriter {
  private out: number[] = [];
  private acc = 0;
  private nbits = 0;
  push(code: number, size: number): void {
    this.acc |= code << this.nbits;
    this.nbits += size;
    while (this.nbits >= 8) {
      this.out.push(this.acc & 0xff);
      this.acc >>>= 8;
      this.nbits -= 8;
    }
  }
  flush(): number[] {
    if (this.nbits > 0) this.out.push(this.acc & 0xff);
    this.acc = 0;
    this.nbits = 0;
    return this.out;
  }
}

/** LZW theo chuẩn GIF. `indices` là chỉ số bảng màu của từng pixel. Trả về các byte đã nén, chưa chia khối. */
export function lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  const bw = new BitWriter();
  let codeSize = minCodeSize + 1;
  let dict = new Map<number, number>();
  let next = eoi + 1;

  bw.push(clear, codeSize);
  if (indices.length === 0) {
    bw.push(eoi, codeSize);
    return bw.flush();
  }

  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
      continue;
    }
    bw.push(prefix, codeSize);
    dict.set(key, next);
    next++;
    if (next > 1 << codeSize && codeSize < 12) codeSize++;
    if (next >= MAX_CODE) {
      bw.push(clear, codeSize);
      dict = new Map();
      next = eoi + 1;
      codeSize = minCodeSize + 1;
    }
    prefix = k;
  }
  bw.push(prefix, codeSize);
  // Bộ giải mã thêm một mục từ điển khi đọc mã cuối cùng, nên bộ mã hóa cũng phải tính trước
  // để EOI được ghi đúng kích thước mã. Thiếu bước này, một số độ dài ảnh sẽ không đọc được.
  next++;
  if (next > 1 << codeSize && codeSize < 12) codeSize++;
  bw.push(eoi, codeSize);
  return bw.flush();
}

/** Đóng gói dữ liệu LZW thành các khối tối đa 255 byte, kết thúc bằng khối rỗng. */
function toSubBlocks(bytes: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i += 255) {
    const chunk = bytes.slice(i, i + 255);
    out.push(chunk.length, ...chunk);
  }
  out.push(0);
  return out;
}

function nextPow2(n: number): number {
  let p = 2;
  while (p < n) p *= 2;
  return p;
}

/** Xây bảng màu và ánh xạ mỗi pixel sang chỉ số. Trả về cả bảng màu RGB và chỉ số trong suốt (-1 nếu không có). */
function quantize(frames: GifFrame[], width: number, height: number): {
  palette: number[];
  transparent: number;
  indices: Uint8Array[];
} {
  const exact = new Map<number, number>();
  const palette: number[] = [];
  let hasTransparent = false;
  let overflow = false;

  for (const f of frames) {
    for (let p = 0; p < width * height; p++) {
      const i = p * 4;
      if (f.buf[i + 3] < 128) {
        hasTransparent = true;
        continue;
      }
      const key = (f.buf[i] << 16) | (f.buf[i + 1] << 8) | f.buf[i + 2];
      if (!exact.has(key)) {
        if (exact.size >= 255) {
          overflow = true;
          break;
        }
        exact.set(key, exact.size);
        palette.push(f.buf[i], f.buf[i + 1], f.buf[i + 2]);
      }
    }
    if (overflow) break;
  }

  if (!overflow) {
    const transparent = hasTransparent ? palette.length / 3 : -1;
    if (hasTransparent) palette.push(0, 0, 0);
    const indices = frames.map((f) => {
      const out = new Uint8Array(width * height);
      for (let p = 0; p < width * height; p++) {
        const i = p * 4;
        if (f.buf[i + 3] < 128) {
          out[p] = transparent;
          continue;
        }
        const key = (f.buf[i] << 16) | (f.buf[i + 1] << 8) | f.buf[i + 2];
        out[p] = exact.get(key) as number;
      }
      return out;
    });
    return { palette, transparent, indices };
  }

  // Lưới 6×6×6 cho ảnh nhiều màu hơn 255.
  const cube: number[] = [];
  for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) cube.push(r * 51, g * 51, b * 51);
  const transparent = hasTransparent ? 216 : -1;
  if (hasTransparent) cube.push(0, 0, 0);
  const indices = frames.map((f) => {
    const out = new Uint8Array(width * height);
    for (let p = 0; p < width * height; p++) {
      const i = p * 4;
      if (f.buf[i + 3] < 128) {
        out[p] = transparent;
        continue;
      }
      const r = Math.round(f.buf[i] / 51);
      const g = Math.round(f.buf[i + 1] / 51);
      const b = Math.round(f.buf[i + 2] / 51);
      out[p] = r * 36 + g * 6 + b;
    }
    return out;
  });
  return { palette: cube, transparent, indices };
}

/** Phóng to nearest-neighbor, trả về bộ đệm mới. */
export function scaleBuffer(buf: Uint8ClampedArray, w: number, h: number, s: number): Uint8ClampedArray {
  if (s === 1) return buf;
  const out = new Uint8ClampedArray(w * s * h * s * 4);
  const ow = w * s;
  for (let y = 0; y < h * s; y++) {
    for (let x = 0; x < ow; x++) {
      const si = ((Math.floor(y / s) * w) + Math.floor(x / s)) * 4;
      const di = (y * ow + x) * 4;
      out[di] = buf[si];
      out[di + 1] = buf[si + 1];
      out[di + 2] = buf[si + 2];
      out[di + 3] = buf[si + 3];
    }
  }
  return out;
}

export function encodeGif(frames: GifFrame[], opts: GifOptions): Uint8Array<ArrayBuffer> {
  if (frames.length === 0) throw new Error('Không có khung để xuất GIF');
  const scale = Math.min(16, Math.max(1, Math.floor(opts.scale ?? 1)));
  const w = opts.width * scale;
  const h = opts.height * scale;
  if (w > 65535 || h > 65535) throw new Error('Ảnh quá lớn cho GIF');
  const scaled = frames.map((f) => ({ buf: scaleBuffer(f.buf, opts.width, opts.height, scale), duration: f.duration }));

  const { palette, transparent, indices } = quantize(scaled, w, h);
  const entries = nextPow2(palette.length / 3);
  const sizeBits = Math.log2(entries) - 1;
  const minCodeSize = Math.max(2, Math.log2(entries));

  const out: number[] = [];
  const u16 = (n: number) => out.push(n & 0xff, (n >> 8) & 0xff);

  // Header và Logical Screen Descriptor
  for (const c of 'GIF89a') out.push(c.charCodeAt(0));
  u16(w);
  u16(h);
  out.push(0x80 | (7 << 4) | sizeBits, 0, 0);

  // Bảng màu toàn cục, đệm bằng 0 đến đủ số mục là lũy thừa của 2
  for (let i = 0; i < entries * 3; i++) out.push(palette[i] ?? 0);

  // NETSCAPE2.0: số lần lặp
  out.push(0x21, 0xff, 0x0b);
  for (const c of 'NETSCAPE2.0') out.push(c.charCodeAt(0));
  out.push(0x03, 0x01);
  u16(opts.loop ?? 0);
  out.push(0x00);

  scaled.forEach((f, fi) => {
    const delay = Math.max(2, Math.round(f.duration / 10));
    const hasT = transparent >= 0;
    // Graphic Control Extension: disposal = 2 (khôi phục nền), cờ trong suốt
    out.push(0x21, 0xf9, 0x04, (2 << 2) | (hasT ? 1 : 0));
    u16(delay);
    out.push(hasT ? transparent : 0, 0x00);
    // Image Descriptor, phủ toàn bộ canvas, không có bảng màu cục bộ
    out.push(0x2c);
    u16(0);
    u16(0);
    u16(w);
    u16(h);
    out.push(0x00);
    out.push(minCodeSize);
    const packed = lzwEncode(indices[fi], minCodeSize);
    for (const byte of toSubBlocks(packed)) out.push(byte);
  });

  out.push(0x3b);
  return Uint8Array.from(out);
}
