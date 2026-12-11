import { check } from './assert.ts';
import { encodeGif, lzwEncode, scaleBuffer, type GifFrame } from '../lib/pixel/gif.ts';

/** Giải mã LZW theo chuẩn GIF, viết độc lập với bộ mã hóa để kiểm chứng chéo. */
function lzwDecode(bytes: number[], minCodeSize: number, expectedLen: number): number[] {
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let codeSize = minCodeSize + 1;
  let table: number[][] = [];
  const reset = () => {
    table = [];
    for (let i = 0; i < clear; i++) table[i] = [i];
    table[clear] = [];
    table[eoi] = [];
    codeSize = minCodeSize + 1;
  };
  reset();
  const out: number[] = [];
  let bitPos = 0;
  const readCode = () => {
    let code = 0;
    for (let i = 0; i < codeSize; i++) {
      const byte = bytes[(bitPos + i) >> 3];
      if (byte === undefined) return -1;
      code |= ((byte >> ((bitPos + i) & 7)) & 1) << i;
    }
    bitPos += codeSize;
    return code;
  };
  let prev: number[] | null = null;
  for (;;) {
    const code = readCode();
    if (code < 0) throw new Error('LZW: hết dữ liệu trước khi gặp EOI');
    if (code === clear) {
      reset();
      prev = null;
      continue;
    }
    if (code === eoi) break;
    let entry: number[];
    if (code < table.length && table[code] !== undefined) {
      entry = table[code];
      if (prev) table.push([...prev, entry[0]]);
    } else if (prev) {
      entry = [...prev, prev[0]];
      table.push(entry);
    } else {
      throw new Error('LZW: mã không hợp lệ');
    }
    out.push(...entry);
    prev = entry;
    if (table.length === 1 << codeSize && codeSize < 12) codeSize++;
  }
  if (out.length !== expectedLen) throw new Error(`LZW: giải ${out.length} chỉ số, cần ${expectedLen}`);
  return out;
}

function unpackSubBlocks(gif: Uint8Array, start: number): { bytes: number[]; end: number } {
  const bytes: number[] = [];
  let p = start;
  for (;;) {
    const len = gif[p++];
    if (len === 0) break;
    for (let i = 0; i < len; i++) bytes.push(gif[p++]);
  }
  return { bytes, end: p };
}

function testLzwRoundtrip() {
  console.log('  • LZW: mã hóa rồi giải lại đúng, kể cả khi bảng từ điển đầy');
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff);
  for (const size of [2, 4, 16, 256]) {
    const n = 20000;
    const idx = new Uint8Array(n);
    for (let i = 0; i < n; i++) idx[i] = rnd() % size;
    const minCode = Math.max(2, Math.log2(size));
    const packed = lzwEncode(idx, minCode);
    const back = lzwDecode(packed, minCode, n);
    check(back.every((v, i) => v === idx[i]), `LZW sai khi bảng ${size} màu`);
  }
  // Quét mọi độ dài để bắt đúng các điểm bảng từ điển sắp đầy và EOI bị lệch kích thước mã
  for (const size of [2, 3, 4]) {
    for (let n = 1; n <= 700; n++) {
      const idx = new Uint8Array(n);
      for (let i = 0; i < n; i++) idx[i] = (i * 7 + (i >> 3)) % size;
      const minCode = Math.max(2, Math.log2(size));
      check(lzwDecode(lzwEncode(idx, minCode), minCode, n).every((v, i) => v === idx[i]), `LZW sai với độ dài ${n}, ${size} màu`);
    }
  }
  const constant = new Uint8Array(50000).fill(3);
  check(lzwDecode(lzwEncode(constant, 2), 2, 50000).every((v) => v === 3), 'LZW ảnh một màu');
}

function testGifStructure() {
  console.log('  • cấu trúc GIF: header, khung, lặp, trong suốt');
  const w = 4, h = 3;
  const a = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    a[p * 4] = p * 10; a[p * 4 + 1] = 0; a[p * 4 + 2] = 255; a[p * 4 + 3] = p === 5 ? 0 : 255;
  }
  const b = a.slice() as Uint8ClampedArray;
  b[0] = 255;
  const frames: GifFrame[] = [{ buf: a, duration: 100 }, { buf: b, duration: 250 }];
  const gif = encodeGif(frames, { width: w, height: h, loop: 0 });

  const sig = String.fromCharCode(...gif.slice(0, 6));
  check(sig === 'GIF89a', 'chữ ký GIF89a');
  const lw = gif[6] | (gif[7] << 8);
  const lh = gif[8] | (gif[9] << 8);
  check(lw === w && lh === h, 'kích thước màn hình logic');
  check(gif[gif.length - 1] === 0x3b, 'kết thúc bằng trailer 0x3B');

  let imageCount = 0;
  let gceCount = 0;
  let netscape = false;
  for (let i = 0; i < gif.length; i++) {
    if (gif[i] === 0x21 && gif[i + 1] === 0xf9 && gif[i + 2] === 0x04) gceCount++;
    if (gif[i] === 0x21 && gif[i + 1] === 0xff && String.fromCharCode(...gif.slice(i + 3, i + 14)) === 'NETSCAPE2.0') netscape = true;
  }
  // Đếm khung bằng cách tìm Image Descriptor sau từng GCE
  for (let i = 0; i < gif.length; i++) {
    if (gif[i] === 0x21 && gif[i + 1] === 0xf9) {
      const after = i + 8;
      if (gif[after] === 0x2c) imageCount++;
    }
  }
  check(gceCount === 2 && imageCount === 2, `phải có 2 khung, nhận được GCE=${gceCount} ảnh=${imageCount}`);
  check(netscape, 'có khối NETSCAPE2.0 để lặp');

  const delay = gif[(() => { for (let i = 0; i < gif.length; i++) if (gif[i] === 0x21 && gif[i + 1] === 0xf9) return i + 4; return 0; })()] | 0;
  check(delay === 10, `thời lượng 100 ms phải thành 10 đơn vị GIF, nhận được ${delay}`);

  // Pixel trong suốt phải dùng chỉ số được khai báo trong GCE
  const gceAt = (() => { for (let i = 0; i < gif.length; i++) if (gif[i] === 0x21 && gif[i + 1] === 0xf9) return i; return 0; })();
  const packedFlags = gif[gceAt + 3];
  check((packedFlags & 1) === 1, 'cờ trong suốt được bật khi có pixel trong suốt');
  check(((packedFlags >> 2) & 7) === 2, 'disposal là khôi phục nền');
}

function testGifDecodePixels() {
  console.log('  • giải lại chỉ số pixel từ file GIF và so với nguồn');
  const w = 5, h = 4;
  const buf = new Uint8ClampedArray(w * h * 4);
  const colors: number[][] = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [0, 0, 0]];
  for (let p = 0; p < w * h; p++) {
    const c = colors[p % 4];
    buf.set([c[0], c[1], c[2], 255], p * 4);
  }
  const gif = encodeGif([{ buf, duration: 50 }], { width: w, height: h });
  // Đọc bảng màu toàn cục
  const packed = gif[10];
  const entries = 2 << (packed & 7);
  const table: number[][] = [];
  for (let i = 0; i < entries; i++) table.push([gif[13 + i * 3], gif[14 + i * 3], gif[15 + i * 3]]);
  const imgStart = (() => { for (let i = 13 + entries * 3; i < gif.length; i++) if (gif[i] === 0x2c) return i; return -1; })();
  const minCode = gif[imgStart + 10];
  const { bytes } = unpackSubBlocks(gif, imgStart + 11);
  const idx = lzwDecode(bytes, minCode, w * h);
  for (let p = 0; p < w * h; p++) {
    const got = table[idx[p]];
    const want = colors[p % 4];
    check(got[0] === want[0] && got[1] === want[1] && got[2] === want[2], `pixel ${p} sai màu: ${got} khác ${want}`);
  }
}

function testScaleAndLimits() {
  console.log('  • phóng to nearest-neighbor và giới hạn');
  const src = new Uint8ClampedArray([1, 2, 3, 255]);
  const big = scaleBuffer(src, 1, 1, 3);
  check(big.length === 3 * 3 * 4 && big.every((v, i) => v === src[i % 4]), 'phóng 3 lần một pixel thành khối 3×3');
  let threw = false;
  try {
    encodeGif([], { width: 2, height: 2 });
  } catch {
    threw = true;
  }
  check(threw, 'không có khung thì báo lỗi');
}

export function runPixelGifTests() {
  console.log('\n🧪 Pixel Forge: xuất GIF');
  testLzwRoundtrip();
  testGifStructure();
  testGifDecodePixels();
  testScaleAndLimits();
}
