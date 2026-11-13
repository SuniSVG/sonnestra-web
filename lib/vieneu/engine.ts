/**
 * Engine VieNeu-TTS v3 Turbo chạy trong trình duyệt, bản dịch của
 * OnnxV3LiteEngine.infer() trong onnx_runtime_lite.py (SDK vieneu 3.8.3).
 *
 * Engine không phụ thuộc onnxruntime-web: nó nhận các model qua interface
 * ModelRunner, nên có thể kiểm thử bằng model giả. Adapter ORT nằm ở cuối file.
 */

import { RepetitionHistory, sampleCode } from './sampling';
import { maxExpectedFrames } from './frames';
import { concatWithGaps } from './wav';
import { phonemizeWithEmotions, type G2PBackend } from './phonemize';
import { splitForSpeech } from './chunk';
import { resolveVoiceId, type VoiceCatalog, type VoicePreset } from './voices';
import { parseNpz, type NpyArray } from './npz';
import {
  CODEC_BASE_URL,
  CODEC_FILES,
  DEFAULT_SAMPLING,
  GAP_SILENCE_SECONDS,
  GRAPH_FILES,
  MODEL_BASE_URL,
  ORT_WASM_BASE,
  VIENEU_SAMPLE_RATE,
} from './constants';
import { fetchBytes, type ProgressFn } from './fetch';

/* ───────────────────────── Kiểu tensor tối thiểu ───────────────────────── */

export type Tensor =
  | { type: 'float32'; data: Float32Array; dims: number[] }
  | { type: 'int64'; data: BigInt64Array; dims: number[] }
  | { type: 'int32'; data: Int32Array; dims: number[] };

export interface ModelRunner {
  /** Trả về các output theo đúng thứ tự khai báo của model. */
  run(feeds: Record<string, Tensor>): Promise<Tensor[]>;
}

export interface VieNeuConfig {
  n_vq: number;
  hidden_size: number;
  num_hidden_layers: number;
  local_num_hidden_layers?: number;
  local_num_attention_heads?: number;
  audio_pad_token_id: number;
  text_prompt_start_token_id: number;
  text_prompt_end_token_id: number;
  speech_generation_start_token_id: number;
  speech_generation_end_token_id: number;
  audio_ref_slot_token_id: number;
  default_style_token_id?: number;
}

export interface VieNeuModels {
  prefill: ModelRunner;
  decodeStep: ModelRunner;
  acoustic: ModelRunner;
  codecDecode: ModelRunner;
}

export interface VieNeuHeads {
  text_emb: NpyArray; // (Vt, H)
  audio_emb: NpyArray; // (n_vq, Va, H)
  xvec_w?: NpyArray; // (H, spk)
  xvec_b?: NpyArray; // (H,)
  xvec_ln_w?: NpyArray; // (H,)
  xvec_ln_b?: NpyArray; // (H,)
  xvec_ln_eps?: NpyArray; // ()
}

export interface VieNeuParts {
  config: VieNeuConfig;
  heads: VieNeuHeads;
  /** Hàm mã hoá phoneme thành id (không thêm token đặc biệt). */
  encodePhonemes: (phonemes: string) => number[];
  models: VieNeuModels;
  g2p: G2PBackend;
  catalog: VoiceCatalog;
}

export interface SynthesisOptions {
  temperature?: number;
  topK?: number;
  topP?: number;
  repetitionPenalty?: number;
  maxNewFrames?: number;
  /** Có áp trần frame theo độ dài phoneme (mặc định bật, như infer() của Python). */
  frameCap?: boolean;
  rand?: () => number;
  /** Được hỏi giữa các frame và các đoạn; trả về true thì dừng ngay với SynthesisCancelledError. */
  shouldCancel?: () => boolean;
}

/** Ném ra khi shouldCancel() báo dừng. name = AbortError để phía UI nhận biết như fetch bị huỷ. */
export class SynthesisCancelledError extends Error {
  constructor() {
    super('Đã dừng tạo giọng');
    this.name = 'AbortError';
  }
}

export interface SynthesisResult {
  samples: Float32Array;
  sampleRate: number;
  voiceId: string;
  chunks: number;
}

/* ───────────────────────── Engine ───────────────────────── */

export class VieNeuEngine {
  readonly sampleRate = VIENEU_SAMPLE_RATE;
  readonly catalog: VoiceCatalog;

  private readonly cfg: VieNeuConfig;
  private readonly H: number;
  private readonly L: number;
  private readonly Lloc: number;
  private readonly nHloc: number;
  private readonly hdLoc: number;
  private readonly nVq: number;
  private readonly textEmb: Float32Array;
  private readonly textVocab: number;
  private readonly audioEmb: Float32Array;
  private readonly audioVocab: number;
  private readonly heads: VieNeuHeads;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly parts: VieNeuParts) {
    this.cfg = parts.config;
    this.catalog = parts.catalog;
    this.H = parts.config.hidden_size;
    this.L = parts.config.num_hidden_layers;
    this.Lloc = parts.config.local_num_hidden_layers ?? 1;
    this.nHloc = parts.config.local_num_attention_heads ?? 8;
    this.hdLoc = this.H / this.nHloc;
    this.nVq = parts.config.n_vq;
    this.heads = parts.heads;
    this.textEmb = parts.heads.text_emb.data;
    this.textVocab = parts.heads.text_emb.shape[0];
    this.audioEmb = parts.heads.audio_emb.data;
    this.audioVocab = parts.heads.audio_emb.shape[1];
  }

  /** Mỗi lần chỉ chạy một yêu cầu: model dùng chung trạng thái trong ORT. */
  private serial<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** Vector 192 chiều của giọng -> anchor (H,), đúng như _speaker_anchor(). */
  private speakerAnchor(spk: number[]): Float32Array | null {
    const { xvec_w, xvec_b, xvec_ln_w, xvec_ln_b, xvec_ln_eps } = this.heads;
    if (!xvec_w || !xvec_b || !xvec_ln_w || !xvec_ln_b || !xvec_ln_eps) {
      throw new Error('vieneu_v3_heads.npz thiếu trọng số xvec_proj');
    }
    const spkDim = xvec_w.shape[1];
    if (spk.length !== spkDim) throw new Error(`speaker_emb có ${spk.length} chiều, cần ${spkDim}`);
    const H = this.H;
    const v = new Float32Array(H);
    for (let h = 0; h < H; h++) {
      let acc = xvec_b.data[h];
      const row = h * spkDim;
      for (let k = 0; k < spkDim; k++) acc += spk[k] * xvec_w.data[row + k];
      v[h] = acc;
    }
    let mean = 0;
    for (let h = 0; h < H; h++) mean += v[h];
    mean /= H;
    let variance = 0;
    for (let h = 0; h < H; h++) variance += (v[h] - mean) ** 2;
    variance /= H;
    const denom = Math.sqrt(variance + xvec_ln_eps.data[0]);
    const out = new Float32Array(H);
    for (let h = 0; h < H; h++) {
      out[h] = ((v[h] - mean) / denom) * xvec_ln_w.data[h] + xvec_ln_b.data[h];
    }
    return out;
  }

  /** Ghép embedding text + mã audio (+ anchor) cho từng hàng, đúng như _embed_rows(). */
  private embedRows(rows: Int32Array, T: number, anchor: Float32Array | null): Float32Array {
    const H = this.H;
    const width = this.nVq + 1;
    const out = new Float32Array(T * H);
    for (let t = 0; t < T; t++) {
      const r = t * width;
      const textBase = rows[r] * H;
      const o = t * H;
      for (let h = 0; h < H; h++) out[o + h] = this.textEmb[textBase + h];
      for (let ch = 0; ch < this.nVq; ch++) {
        const id = rows[r + 1 + ch];
        if (id === this.cfg.audio_pad_token_id) continue;
        const base = (ch * this.audioVocab + id) * H;
        for (let h = 0; h < H; h++) out[o + h] += this.audioEmb[base + h];
      }
      if (anchor) for (let h = 0; h < H; h++) out[o + h] += anchor[h];
    }
    return out;
  }

  /** Dựng hàng đầu vào: [style, <tps>, phoneme..., <tpe>] và đoạn mã tham chiếu của giọng. */
  private buildRows(phonemes: string, refCodes: number[][] | null, styleId: number): { rows: Int32Array; T: number } {
    const phoneIds = this.parts.encodePhonemes(phonemes);
    const textIds = [styleId, this.cfg.text_prompt_start_token_id, ...phoneIds, this.cfg.text_prompt_end_token_id];
    const width = this.nVq + 1;
    const refLen = refCodes ? refCodes.length : 0;
    const T = textIds.length + refLen;
    const rows = new Int32Array(T * width);
    for (let t = 0; t < T; t++) {
      for (let ch = 1; ch < width; ch++) rows[t * width + ch] = this.cfg.audio_pad_token_id;
    }
    textIds.forEach((id, t) => {
      rows[t * width] = id;
    });
    if (refCodes) {
      refCodes.forEach((frame, i) => {
        const t = textIds.length + i;
        rows[t * width] = this.cfg.audio_ref_slot_token_id;
        for (let ch = 0; ch < this.nVq; ch++) rows[t * width + 1 + ch] = frame[ch];
      });
    }
    return { rows, T };
  }

  private zeros(dims: number[]): Tensor {
    return { type: 'float32', data: new Float32Array(dims.reduce((a, b) => a * b, 1)), dims };
  }

  /** Lấy mẫu một khung (n_vq mã) từ trạng thái ẩn h, đúng như _acoustic_frame(). */
  private async acousticFrame(
    h: Float32Array,
    s: Required<Pick<SynthesisOptions, 'temperature' | 'topK' | 'topP' | 'repetitionPenalty'>>,
    hist: RepetitionHistory | null,
    rand: () => number,
  ): Promise<{ codes: number[]; eos: boolean }> {
    const H = this.H;
    const sgs = this.cfg.speech_generation_start_token_id;
    const tok = new Float32Array(2 * H);
    tok.set(h.subarray(0, H), 0);
    tok.set(this.textEmb.subarray(sgs * H, sgs * H + H), H);

    const emptyPast = (): Record<string, Tensor> => {
      const feeds: Record<string, Tensor> = {};
      for (let i = 0; i < this.Lloc; i++) {
        feeds[`past_k_${i}`] = this.zeros([1, this.nHloc, 0, this.hdLoc]);
        feeds[`past_v_${i}`] = this.zeros([1, this.nHloc, 0, this.hdLoc]);
      }
      return feeds;
    };

    const first = await this.acoustic.run({
      token_emb: { type: 'float32', data: tok, dims: [1, 2, H] },
      position_ids: { type: 'int64', data: BigInt64Array.from([BigInt(0), BigInt(1)]), dims: [1, 2] },
      ...emptyPast(),
    });
    let hidden = first[0].data as Float32Array;
    let pastK = first.slice(1, 1 + this.Lloc);
    let pastV = first.slice(1 + this.Lloc, 1 + 2 * this.Lloc);
    const slot0 = hidden.slice(0, H);

    const sample = (ch: number, vec: Float32Array): number => {
      const logits = new Float32Array(this.audioVocab);
      const base = ch * this.audioVocab * H;
      for (let v = 0; v < this.audioVocab; v++) {
        let acc = 0;
        const row = base + v * H;
        for (let k = 0; k < H; k++) acc += vec[k] * this.audioEmb[row + k];
        logits[v] = acc;
      }
      const prev = hist ? hist.channel(ch).keys() : null;
      const code = sampleCode(logits, s, prev, rand);
      hist?.channel(ch).add(code);
      return code;
    };

    const codes: number[] = [sample(0, hidden.slice(H, 2 * H))];
    for (let ch = 1; ch < this.nVq; ch++) {
      const prevCode = codes[codes.length - 1];
      const emb = this.audioEmb.slice((ch - 1) * this.audioVocab * H + prevCode * H, (ch - 1) * this.audioVocab * H + prevCode * H + H);
      const feeds: Record<string, Tensor> = {
        token_emb: { type: 'float32', data: emb, dims: [1, 1, H] },
        position_ids: { type: 'int64', data: BigInt64Array.from([BigInt(ch + 1)]), dims: [1, 1] },
      };
      for (let i = 0; i < this.Lloc; i++) {
        feeds[`past_k_${i}`] = pastK[i];
        feeds[`past_v_${i}`] = pastV[i];
      }
      const out = await this.acoustic.run(feeds);
      hidden = out[0].data as Float32Array;
      pastK = out.slice(1, 1 + this.Lloc);
      pastV = out.slice(1 + this.Lloc, 1 + 2 * this.Lloc);
      codes.push(sample(ch, hidden.slice(0, H)));
    }

    // EOS: argmax của head văn bản trên trạng thái slot0.
    let best = 0;
    let bestVal = -Infinity;
    for (let v = 0; v < this.textVocab; v++) {
      let acc = 0;
      const row = v * H;
      for (let k = 0; k < H; k++) acc += slot0[k] * this.textEmb[row + k];
      if (acc > bestVal) {
        bestVal = acc;
        best = v;
      }
    }
    return { codes, eos: best === this.cfg.speech_generation_end_token_id };
  }

  private get acoustic(): ModelRunner {
    return this.parts.models.acoustic;
  }

  /** Vòng sinh khung, đúng như _gen_once() trong infer(). */
  private async generateFrames(
    promptEmbeds: Float32Array,
    T: number,
    anchor: Float32Array | null,
    maxNew: number,
    s: Required<Pick<SynthesisOptions, 'temperature' | 'topK' | 'topP' | 'repetitionPenalty'>> &
      Pick<SynthesisOptions, 'shouldCancel'>,
    rand: () => number,
  ): Promise<number[][]> {
    const H = this.H;
    const pre = await this.parts.models.prefill.run({
      inputs_embeds: { type: 'float32', data: promptEmbeds, dims: [1, T, H] },
    });
    const preHidden = pre[0].data as Float32Array;
    let pastK = pre.slice(1, 1 + this.L);
    let pastV = pre.slice(1 + this.L, 1 + 2 * this.L);
    let h = preHidden.slice((T - 1) * H, T * H);

    const hist = s.repetitionPenalty !== 1 ? new RepetitionHistory(this.nVq, DEFAULT_SAMPLING.repetitionWindow) : null;
    const frames: number[][] = [];
    const sgs = this.cfg.speech_generation_start_token_id;
    const width = this.nVq + 1;

    for (let t = 0; t < maxNew; t++) {
      if (s.shouldCancel?.()) throw new SynthesisCancelledError();
      const { codes, eos } = await this.acousticFrame(h, s, hist, rand);
      frames.push(codes);
      if (eos) break;

      const slot = new Int32Array(width);
      slot[0] = sgs;
      codes.forEach((c, i) => {
        slot[1 + i] = c;
      });
      const se = this.embedRows(slot, 1, anchor);
      const feeds: Record<string, Tensor> = {
        inputs_embeds: { type: 'float32', data: se, dims: [1, 1, H] },
        position_ids: { type: 'int64', data: BigInt64Array.from([BigInt(T + t)]), dims: [1, 1] },
      };
      for (let i = 0; i < this.L; i++) {
        feeds[`past_k_${i}`] = pastK[i];
        feeds[`past_v_${i}`] = pastV[i];
      }
      const out = await this.parts.models.decodeStep.run(feeds);
      h = (out[0].data as Float32Array).slice(0, H);
      pastK = out.slice(1, 1 + this.L);
      pastV = out.slice(1 + this.L, 1 + 2 * this.L);
    }
    return frames;
  }

  /** Giải mã mã codec thành sóng âm mono, đúng như _decode_codes(). */
  private async decodeCodes(frames: number[][]): Promise<Float32Array> {
    const T = frames.length;
    const codes = new Int32Array(T * this.nVq);
    frames.forEach((f, t) => f.forEach((c, ch) => (codes[t * this.nVq + ch] = c)));
    const out = await this.parts.models.codecDecode.run({
      audio_codes: { type: 'int32', data: codes, dims: [1, T, this.nVq] },
      audio_code_lengths: { type: 'int32', data: Int32Array.from([T]), dims: [1] },
    });
    const wav = out[0];
    const dims = wav.dims;
    const C = dims.length === 3 ? dims[1] : 1;
    const S = dims[dims.length - 1];
    const src = wav.data as Float32Array;
    const mono = new Float32Array(S);
    for (let c = 0; c < C; c++) {
      const base = c * S;
      for (let s = 0; s < S; s++) mono[s] += src[base + s] / C;
    }
    return mono;
  }

  /** Tạo giọng cho một đoạn ngắn (một lần chạy model). */
  private async synthesizeChunk(
    text: string,
    preset: VoicePreset,
    s: Required<Pick<SynthesisOptions, 'temperature' | 'topK' | 'topP' | 'repetitionPenalty'>> &
      Pick<SynthesisOptions, 'maxNewFrames' | 'frameCap' | 'rand' | 'shouldCancel'>,
  ): Promise<Float32Array> {
    const phonemes = phonemizeWithEmotions(text, this.parts.g2p);
    if (!phonemes.trim()) return new Float32Array(0);

    let maxNew = s.maxNewFrames ?? DEFAULT_SAMPLING.maxNewFrames;
    if (s.frameCap !== false) maxNew = Math.min(maxNew, maxExpectedFrames(phonemes));

    const anchor = this.speakerAnchor(preset.speaker_emb);
    const { rows, T } = this.buildRows(phonemes, preset.codes, this.cfg.default_style_token_id ?? 16);
    const prompt = this.embedRows(rows, T, anchor);
    const frames = await this.generateFrames(prompt, T, anchor, maxNew, s, s.rand ?? Math.random);
    if (frames.length === 0) return new Float32Array(0);
    return this.decodeCodes(frames);
  }

  /**
   * Tạo giọng cho văn bản bất kỳ. Văn bản được chia đoạn theo đoạn văn và câu,
   * mỗi đoạn chạy riêng rồi ghép với khoảng lặng giữa các đoạn.
   */
  synthesize(
    text: string,
    voiceId: string,
    opts: SynthesisOptions = {},
    onChunk?: (done: number, total: number) => void,
  ): Promise<SynthesisResult> {
    return this.serial(async () => {
      const id = resolveVoiceId(voiceId, this.catalog);
      const preset = this.catalog.presets[id];
      if (!preset) throw new Error('Không tìm thấy giọng');

      const s = {
        temperature: opts.temperature ?? DEFAULT_SAMPLING.temperature,
        topK: opts.topK ?? DEFAULT_SAMPLING.topK,
        topP: opts.topP ?? DEFAULT_SAMPLING.topP,
        repetitionPenalty: opts.repetitionPenalty ?? DEFAULT_SAMPLING.repetitionPenalty,
        maxNewFrames: opts.maxNewFrames,
        frameCap: opts.frameCap,
        rand: opts.rand,
        shouldCancel: opts.shouldCancel,
      };

      const chunks = splitForSpeech(text);
      const parts: Float32Array[] = [];
      const gaps: number[] = [];
      for (let i = 0; i < chunks.length; i++) {
        if (s.shouldCancel?.()) throw new SynthesisCancelledError();
        const wav = await this.synthesizeChunk(chunks[i].text, preset, s);
        parts.push(wav);
        gaps.push(
          chunks[i].gapAfter === 'paragraph'
            ? GAP_SILENCE_SECONDS.paragraph
            : chunks[i].gapAfter === 'sentence'
              ? GAP_SILENCE_SECONDS.sentence
              : 0,
        );
        onChunk?.(i + 1, chunks.length);
      }
      const samples = concatWithGaps(parts, gaps, this.sampleRate);
      return { samples, sampleRate: this.sampleRate, voiceId: id, chunks: chunks.length };
    });
  }
}

/* ───────────────────────── Tải model và adapter ORT ───────────────────────── */

interface OrtModule {
  env: { wasm: { wasmPaths: string; numThreads: number; proxy: boolean } };
  Tensor: new (type: string, data: ArrayBufferView, dims: number[]) => { type: string; data: ArrayBufferView; dims: readonly number[] };
  InferenceSession: {
    create(
      model: ArrayBuffer,
      options: { executionProviders: string[]; externalData?: { path: string; data: ArrayBuffer }[] },
    ): Promise<OrtSession>;
  };
}

interface OrtSession {
  inputNames: readonly string[];
  outputNames: readonly string[];
  run(feeds: Record<string, unknown>): Promise<Record<string, { type: string; data: ArrayBufferView; dims: readonly number[] }>>;
}

function ortRunner(ort: OrtModule, session: OrtSession): ModelRunner {
  return {
    async run(feeds) {
      const input: Record<string, unknown> = {};
      for (const [name, t] of Object.entries(feeds)) {
        input[name] = new ort.Tensor(t.type, t.data, t.dims);
      }
      const out = await session.run(input);
      return session.outputNames.map((name) => {
        const o = out[name];
        return { type: o.type, data: o.data, dims: [...o.dims] } as Tensor;
      });
    },
  };
}

export interface LoadOptions {
  onProgress?: (stage: string, loaded: number, total: number) => void;
  g2p: G2PBackend;
  catalog: VoiceCatalog;
  modelBase?: string;
  codecBase?: string;
}

/**
 * Tải toàn bộ model VieNeu (LM ONNX, heads, tokenizer, codec) và dựng engine.
 * Dung lượng lớn: phải tải đủ trước khi nói được.
 */
export async function loadVieNeu(opts: LoadOptions): Promise<VieNeuEngine> {
  const modelBase = opts.modelBase ?? MODEL_BASE_URL;
  const codecBase = opts.codecBase ?? CODEC_BASE_URL;
  const report = (stage: string): ProgressFn => (loaded, total) => opts.onProgress?.(stage, loaded, total);

  const configBytes = await fetchBytes(`${modelBase}/${GRAPH_FILES.config}`, report('config'));
  const config = JSON.parse(new TextDecoder().decode(configBytes)) as VieNeuConfig;

  const tokBytes = await fetchBytes(`${modelBase}/${GRAPH_FILES.tokenizer}`, report('tokenizer'));
  const { Tokenizer } = await import('@huggingface/tokenizers');
  const tokenizer = new Tokenizer(JSON.parse(new TextDecoder().decode(tokBytes)), {});

  const headsBuf = await fetchBytes(`${modelBase}/${GRAPH_FILES.heads}`, report('heads'));
  const heads = (await parseNpz(headsBuf)) as unknown as VieNeuHeads;

  const ort = (await import('onnxruntime-web')) as unknown as OrtModule;
  ort.env.wasm.wasmPaths = ORT_WASM_BASE;
  ort.env.wasm.numThreads = 1; // không có COOP/COEP nên không có SharedArrayBuffer
  ort.env.wasm.proxy = false;

  const backboneData = await fetchBytes(`${modelBase}/${GRAPH_FILES.backboneData}`, report('backbone'));
  const graph = async (file: string) =>
    fetchBytes(`${modelBase}/${file}`, report(file));
  const create = async (buf: ArrayBuffer, external?: ArrayBuffer, path?: string) =>
    ort.InferenceSession.create(buf, {
      executionProviders: ['wasm'],
      ...(external && path ? { externalData: [{ path, data: external }] } : {}),
    });

  const prefill = await create(await graph(GRAPH_FILES.prefill), backboneData, GRAPH_FILES.backboneData);
  const decodeStep = await create(await graph(GRAPH_FILES.decodeStep), backboneData, GRAPH_FILES.backboneData);
  const acoustic = await create(await graph(GRAPH_FILES.acoustic), backboneData, GRAPH_FILES.backboneData);

  const codecData = await fetchBytes(`${codecBase}/${CODEC_FILES.decodeData}`, report('codec'));
  const codec = await create(await fetchBytes(`${codecBase}/${CODEC_FILES.decodeFull}`, report('codec')), codecData, CODEC_FILES.decodeData);

  opts.onProgress?.('ready', 1, 1);
  return new VieNeuEngine({
    config,
    heads,
    encodePhonemes: (phonemes) => tokenizer.encode(phonemes, { add_special_tokens: false }).ids,
    models: {
      prefill: ortRunner(ort, prefill),
      decodeStep: ortRunner(ort, decodeStep),
      acoustic: ortRunner(ort, acoustic),
      codecDecode: ortRunner(ort, codec),
    },
    g2p: opts.g2p,
    catalog: opts.catalog,
  });
}

