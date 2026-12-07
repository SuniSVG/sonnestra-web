/**
 * SHA-256 tính dần theo từng đoạn, để băm file lớn (tới 2 GB) mà không đọc cả file vào bộ nhớ.
 * Web Crypto không có băm dần, nên dùng bản này. Kết quả khớp với SHA-256 chuẩn (kiểm tra bằng tests).
 */

const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const H0 = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];

function rotr(x: number, n: number): number {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

export class Sha256Stream {
  private h: number[] = H0.slice();
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private total = 0;
  private readonly w = new Uint32Array(64);

  /** Thêm dữ liệu. Có thể gọi nhiều lần với các đoạn bất kỳ. */
  update(data: Uint8Array): void {
    this.total += data.length;
    this.write(data);
  }

  /** Trả về chuỗi hex 64 ký tự. Gọi một lần sau khi đã update xong. */
  digestHex(): string {
    const bitLen = this.total * 8;
    const padLen = (this.bufLen < 56 ? 56 : 120) - this.bufLen;
    const tail = new Uint8Array(padLen + 8);
    tail[0] = 0x80;
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen % 0x100000000;
    tail[padLen] = (hi >>> 24) & 0xff;
    tail[padLen + 1] = (hi >>> 16) & 0xff;
    tail[padLen + 2] = (hi >>> 8) & 0xff;
    tail[padLen + 3] = hi & 0xff;
    tail[padLen + 4] = (lo >>> 24) & 0xff;
    tail[padLen + 5] = (lo >>> 16) & 0xff;
    tail[padLen + 6] = (lo >>> 8) & 0xff;
    tail[padLen + 7] = lo & 0xff;
    this.write(tail);
    return this.h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  private write(data: Uint8Array): void {
    let offset = 0;
    if (this.bufLen > 0) {
      const take = Math.min(64 - this.bufLen, data.length);
      this.buf.set(data.subarray(0, take), this.bufLen);
      this.bufLen += take;
      offset = take;
      if (this.bufLen === 64) {
        this.compress(this.buf, 0);
        this.bufLen = 0;
      }
    }
    while (data.length - offset >= 64) {
      this.compress(data, offset);
      offset += 64;
    }
    if (offset < data.length) {
      this.buf.set(data.subarray(offset), 0);
      this.bufLen = data.length - offset;
    }
  }

  private compress(block: Uint8Array, off: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i++) {
      const j = off + i * 4;
      w[i] = (block[j] << 24) | (block[j + 1] << 16) | (block[j + 2] << 8) | block[j + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = this.h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    this.h = [
      (this.h[0] + a) >>> 0,
      (this.h[1] + b) >>> 0,
      (this.h[2] + c) >>> 0,
      (this.h[3] + d) >>> 0,
      (this.h[4] + e) >>> 0,
      (this.h[5] + f) >>> 0,
      (this.h[6] + g) >>> 0,
      (this.h[7] + hh) >>> 0,
    ];
  }
}

/** Băm một File/Blob bằng cách đọc theo đoạn. */
export async function sha256OfBlob(blob: Blob): Promise<string> {
  const hasher = new Sha256Stream();
  const reader = blob.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    hasher.update(value);
  }
  return hasher.digestHex();
}
