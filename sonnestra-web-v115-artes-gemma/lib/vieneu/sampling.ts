/**
 * Lấy mẫu mã codec và lịch sử phạt lặp, bản dịch của
 * _sample() trong onnx_runtime_lite.py và rep_history.py.
 */

/** Cửa sổ trượt cho một codebook: chỉ các mã xuất hiện trong `window` frame gần nhất bị phạt. */
export class ChannelWindow {
  private readonly counts = new Map<number, number>();
  private readonly order: number[] = [];

  constructor(private readonly window: number) {}

  add(code: number): void {
    this.counts.set(code, (this.counts.get(code) ?? 0) + 1);
    if (this.window > 0) {
      this.order.push(code);
      if (this.order.length > this.window) {
        const old = this.order.shift() as number;
        const n = this.counts.get(old) ?? 0;
        if (n <= 1) this.counts.delete(old);
        else this.counts.set(old, n - 1);
      }
    }
  }

  keys(): number[] {
    return Array.from(this.counts.keys());
  }

  get size(): number {
    return this.counts.size;
  }
}

export class RepetitionHistory {
  readonly channels: ChannelWindow[];

  constructor(nChannels: number, window: number) {
    this.channels = Array.from({ length: nChannels }, () => new ChannelWindow(window));
  }

  channel(ch: number): ChannelWindow {
    return this.channels[ch];
  }
}

export interface CodeSamplingOptions {
  temperature: number;
  topK: number;
  topP: number;
  repetitionPenalty: number;
}

export function argmax(values: ArrayLike<number>): number {
  let best = 0;
  for (let i = 1; i < values.length; i++) {
    if (values[i] > values[best]) best = i;
  }
  return best;
}

/**
 * Chọn một mã từ logits. `prev` là các mã đã dùng gần đây trên cùng codebook,
 * bị phạt theo repetitionPenalty trước khi lấy mẫu (giống bản Python).
 * `rand` nhận vào trong khoảng [0, 1) và có thể thay thế để kiểm thử.
 */
export function sampleCode(
  rawLogits: Float32Array,
  opts: CodeSamplingOptions,
  prev: Iterable<number> | null,
  rand: () => number = Math.random,
): number {
  const logits = Float32Array.from(rawLogits);
  const rep = opts.repetitionPenalty;

  if (rep !== 1 && prev) {
    for (const idx of prev) {
      const v = logits[idx];
      logits[idx] = v < 0 ? v * rep : v / rep;
    }
  }

  if (!(opts.temperature > 0)) return argmax(logits);

  const V = logits.length;
  for (let i = 0; i < V; i++) logits[i] /= opts.temperature;

  // top-k trước: sắp xếp và softmax chỉ trên k ứng viên.
  let cand: number[];
  if (opts.topK > 0 && opts.topK < V) {
    const idx = Array.from({ length: V }, (_, i) => i);
    idx.sort((a, b) => logits[b] - logits[a]);
    cand = idx.slice(0, opts.topK);
  } else {
    cand = Array.from({ length: V }, (_, i) => i).sort((a, b) => logits[b] - logits[a]);
  }

  const cs = cand.map((i) => logits[i]);
  const maxLogit = cs[0];
  const exps = cs.map((v) => Math.exp(v - maxLogit));
  const sumExp = exps.reduce((a, b) => a + b, 0);
  let p = exps.map((e) => e / sumExp);

  if (opts.topP > 0 && opts.topP < 1) {
    let cum = 0;
    const kept = p.map((pi) => {
      const keep = cum < opts.topP; // (cumsum - p) < top_p
      cum += pi;
      return keep ? pi : 0;
    });
    const total = kept.reduce((a, b) => a + b, 0);
    p = kept.map((pi) => pi / total);
  }

  const r = rand() * p.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < p.length; i++) {
    acc += p[i];
    if (r < acc) return cand[i];
  }
  return cand[cand.length - 1];
}
