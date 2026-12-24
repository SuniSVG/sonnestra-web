/**
 * Đọc file .npz (zip chứa các .npy) ngay trong trình duyệt. Chỉ hỗ trợ
 * mảng số thực và số nguyên 64-bit, đủ cho vieneu_v3_heads.npz.
 * Giải nén DEFLATE dùng DecompressionStream('deflate-raw').
 */

export interface NpyArray {
  shape: number[];
  /** Luôn được chuyển sang Float32Array để dùng chung cho engine. */
  data: Float32Array;
}

const LOCAL_SIG = 0x04034b50;
const CENTRAL_SIG = 0x02014b50;
const EOCD_SIG = 0x06054b50;

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt chưa hỗ trợ DecompressionStream');
  }
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Liệt kê các entry trong zip qua thư mục trung tâm (central directory). */
export async function readZipEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === EOCD_SIG) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('File npz không hợp lệ (thiếu EOCD)');

  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const entries = new Map<string, Uint8Array>();
  const dec = new TextDecoder();

  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== CENTRAL_SIG) throw new Error('File npz không hợp lệ (central directory)');
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;

    if (view.getUint32(localOffset, true) !== LOCAL_SIG) throw new Error('File npz không hợp lệ (local header)');
    const lNameLen = view.getUint16(localOffset + 26, true);
    const lExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const raw = bytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) entries.set(name, raw);
    else if (method === 8) entries.set(name, await inflateRaw(raw));
    else throw new Error(`Phương thức nén ${method} chưa được hỗ trợ`);
  }
  return entries;
}

/** Đọc header .npy: trả về descr, shape và vị trí dữ liệu. */
export function parseNpy(bytes: Uint8Array): { descr: string; shape: number[]; dataOffset: number } {
  if (bytes[0] !== 0x93 || String.fromCharCode(...bytes.subarray(1, 6)) !== 'NUMPY') {
    throw new Error('Không phải mảng .npy');
  }
  const major = bytes[6];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let headerLen: number;
  let headerStart: number;
  if (major === 1) {
    headerLen = view.getUint16(8, true);
    headerStart = 10;
  } else {
    headerLen = view.getUint32(8, true);
    headerStart = 12;
  }
  const header = new TextDecoder(major >= 3 ? 'utf-8' : 'latin1').decode(
    bytes.subarray(headerStart, headerStart + headerLen),
  );
  const descr = /'descr':\s*'([^']+)'/.exec(header)?.[1];
  const shapeText = /'shape':\s*\(([^)]*)\)/.exec(header)?.[1];
  if (!descr || shapeText === undefined) throw new Error('Header .npy không đọc được');
  if (/'fortran_order':\s*True/.test(header)) throw new Error('Mảng .npy theo thứ tự cột (Fortran) chưa được hỗ trợ');
  const shape = shapeText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s));
  return { descr, shape, dataOffset: headerStart + headerLen };
}

function float16ToFloat32(bits: number): number {
  const sign = bits & 0x8000 ? -1 : 1;
  const exp = (bits >> 10) & 0x1f;
  const frac = bits & 0x3ff;
  if (exp === 0) return sign * Math.pow(2, -14) * (frac / 1024);
  if (exp === 0x1f) return frac ? NaN : sign * Infinity;
  return sign * Math.pow(2, exp - 15) * (1 + frac / 1024);
}

export function npyToFloat32(bytes: Uint8Array): NpyArray {
  const { descr, shape, dataOffset } = parseNpy(bytes);
  const count = shape.reduce((a, b) => a * b, 1); // shape () -> 1 phần tử
  const kind = descr.slice(1);
  const elemSize = { f2: 2, f4: 4, f8: 8, i8: 8 }[kind];
  if (!elemSize) throw new Error(`Kiểu dữ liệu .npy ${descr} chưa được hỗ trợ`);
  const view = new DataView(bytes.buffer, bytes.byteOffset + dataOffset, count * elemSize);
  const data = new Float32Array(count);
  const little = descr[0] === '<' || descr[0] === '|';

  switch (kind) {
    case 'f4':
      for (let i = 0; i < count; i++) data[i] = view.getFloat32(i * 4, little);
      break;
    case 'f8':
      for (let i = 0; i < count; i++) data[i] = view.getFloat64(i * 8, little);
      break;
    case 'f2':
      for (let i = 0; i < count; i++) data[i] = float16ToFloat32(view.getUint16(i * 2, little));
      break;
    case 'i8':
      for (let i = 0; i < count; i++) data[i] = Number(view.getBigInt64(i * 8, little));
      break;
  }
  return { shape, data };
}

/** Đọc toàn bộ .npz thành map tên -> mảng (tên không có đuôi .npy). */
export async function parseNpz(buffer: ArrayBuffer): Promise<Record<string, NpyArray>> {
  const entries = await readZipEntries(buffer);
  const out: Record<string, NpyArray> = {};
  for (const [name, bytes] of entries) {
    const key = name.replace(/\.npy$/, '');
    out[key] = npyToFloat32(bytes);
  }
  return out;
}
