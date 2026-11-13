/**
 * Chuyển văn bản tiếng Việt thành âm vị bằng sea-g2p (WASM, chạy trong trình duyệt).
 * Phần tách thẻ cảm xúc khớp với phonemize_text_with_emotions() trong phonemize_text.py.
 */

import { G2P_DICT_URL, G2P_WASM_URL } from './constants';
import { fetchBytes, type ProgressFn } from './fetch';

export interface G2PBackend {
  /** Chuẩn hoá (tuỳ chọn punc_norm) rồi chuyển thành âm vị. */
  phonemize(text: string, puncNorm: boolean): string;
  /** Quy tắc dấu câu cuối của sea-g2p (punc_norm). */
  puncNorm(text: string): string;
}

const EMOTION_TAG_TO_K: Record<string, number> = {
  chuckle: 1, 'cười': 1, cuoi: 1,
  sigh: 2, 'thở dài': 2, 'tho dai': 2,
  'clear throat': 3, 'hắng giọng': 3, 'hang giong': 3,
};

/** Tách [thẻ] hoặc <|emotion_k|> ra khỏi văn bản; chỉ các phần lẻ là thẻ. */
const EMOTION_SPLIT_RE = /(\[[^\]]+\]|<\|emotion_\d+\|>)/;
const ATTACHING_PUNCT = new Set([...'.,!?;:…)]}"\'’”']);

export function emotionTagToken(tag: string): string | null {
  const t = tag.trim();
  if (t.startsWith('<|')) return t;
  const inner = t.slice(1, -1).trim().toLowerCase();
  const k = EMOTION_TAG_TO_K[inner];
  return k !== undefined ? `<|emotion_${k}|>` : null;
}

/**
 * Bản dịch của phonemize_text_with_emotions(): văn bản không có thẻ đi thẳng
 * qua G2P với punc_norm, còn các đoạn giữa thẻ thì không punc_norm và chỉ áp
 * punc_norm một lần ở cuối toàn bộ chunk.
 */
export function phonemizeWithEmotions(text: string, g2p: G2PBackend): string {
  if (!text.includes('[') && !text.includes('<|emotion_')) {
    return g2p.phonemize(text, true);
  }
  let out = '';
  text.split(EMOTION_SPLIT_RE).forEach((part, i) => {
    if (i % 2 === 1) {
      const token = emotionTagToken(part);
      if (token !== null) {
        out = out ? `${out} ${token}` : token;
        return;
      }
    }
    const ph = part && part.trim() ? g2p.phonemize(part, false) : '';
    if (!ph) return;
    if (!out) out = ph;
    else if (ATTACHING_PUNCT.has(ph[0])) out += ph;
    else out += ` ${ph}`;
  });
  return g2p.puncNorm(out);
}

/* ───────────── Lớp gọi WASM (ABI sg_* trong vieneu-g2p-wasm/src/wasm.rs) ───────────── */

interface SeaG2pExports {
  memory: WebAssembly.Memory;
  sg_alloc(len: number): number;
  sg_free(ptr: number, len: number): void;
  sg_init(ptr: number, len: number): number;
  sg_run(ptr: number, len: number, puncNorm: number): bigint;
  sg_punc_norm(ptr: number, len: number): bigint;
  sg_last_error(): bigint;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export class SeaG2pWasm implements G2PBackend {
  constructor(private readonly ex: SeaG2pExports) {}

  private bytes(ptr: number, len: number): Uint8Array {
    return new Uint8Array(this.ex.memory.buffer, ptr, len);
  }

  private lastError(): string {
    const packed = this.ex.sg_last_error();
    if (packed === BigInt(0)) return 'lỗi không xác định';
    const ptr = Number(packed >> BigInt(32));
    const len = Number(packed & BigInt(0xffffffff));
    const msg = decoder.decode(this.bytes(ptr, len));
    this.ex.sg_free(ptr, len);
    return msg;
  }

  /** Đưa chuỗi UTF-8 vào bộ nhớ wasm, gọi fn(ptr, len) rồi giải phóng. */
  private withText<T>(text: string, fn: (ptr: number, len: number) => T): T {
    const data = encoder.encode(text);
    const ptr = this.ex.sg_alloc(data.length);
    try {
      this.bytes(ptr, data.length).set(data);
      return fn(ptr, data.length);
    } finally {
      this.ex.sg_free(ptr, data.length);
    }
  }

  /** Lấy chuỗi UTF-8 từ kết quả đóng gói (ptr << 32 | len) và giải phóng bộ nhớ. */
  private takePacked(packed: bigint): string {
    const ptr = Number(packed >> BigInt(32));
    const len = Number(packed & BigInt(0xffffffff));
    const text = decoder.decode(this.bytes(ptr, len));
    this.ex.sg_free(ptr, len);
    return text;
  }

  init(dict: ArrayBuffer): void {
    const data = new Uint8Array(dict);
    const ptr = this.ex.sg_alloc(data.length);
    let rc: number;
    try {
      this.bytes(ptr, data.length).set(data);
      rc = this.ex.sg_init(ptr, data.length);
    } finally {
      this.ex.sg_free(ptr, data.length);
    }
    if (rc !== 0) throw new Error(`Không khởi tạo được sea-g2p (mã ${rc}): ${this.lastError()}`);
  }

  phonemize(text: string, puncNorm: boolean): string {
    if (!text) return '';
    const packed = this.withText(text, (ptr, len) => this.ex.sg_run(ptr, len, puncNorm ? 1 : 0));
    if (packed === BigInt(0)) throw new Error(`sea-g2p lỗi: ${this.lastError()}`);
    return this.takePacked(packed);
  }

  puncNorm(text: string): string {
    if (!text) return '';
    const packed = this.withText(text, (ptr, len) => this.ex.sg_punc_norm(ptr, len));
    if (packed === BigInt(0)) throw new Error(`punc_norm lỗi: ${this.lastError()}`);
    return this.takePacked(packed);
  }
}

/** Kiểm tra nhanh xem bộ phonemizer đã được build và đặt vào public/ chưa. */
export async function isG2pInstalled(): Promise<boolean> {
  try {
    const [a, b] = await Promise.all([
      fetch(G2P_WASM_URL, { method: 'HEAD' }),
      fetch(G2P_DICT_URL, { method: 'HEAD' }),
    ]);
    return a.ok && b.ok;
  } catch {
    return false;
  }
}

/** Giải nén gzip bằng API có sẵn trong trình duyệt (DecompressionStream). */
async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt chưa hỗ trợ giải nén gzip. Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.');
  }
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

/** Tải wasm và từ điển, khởi tạo sea-g2p. Gọi một lần, kết quả được tái sử dụng. */
export async function loadSeaG2p(onProgress?: ProgressFn): Promise<G2PBackend> {
  const dictPromise = fetchBytes(G2P_DICT_URL, onProgress).then((b) =>
    G2P_DICT_URL.endsWith('.gz') ? gunzip(b) : b,
  );
  dictPromise.catch(() => undefined); // nếu wasm lỗi trước, tránh unhandled rejection; lỗi vẫn được ném ở dưới
  const wasmBytes = await fetchBytes(G2P_WASM_URL);
  const { instance } = await WebAssembly.instantiate(wasmBytes, {});
  const g2p = new SeaG2pWasm(instance.exports as unknown as SeaG2pExports);
  g2p.init(await dictPromise);
  return g2p;
}
