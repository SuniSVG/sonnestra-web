'use client';

import type * as OrtTypes from 'onnxruntime-web';
import {
  maxExpectedFrames,
  phonemizeTextWithEmotions,
  SeapPhonemeDict,
  VieNeuTokenizer,
} from './vieneu-seap';
import { getVieNeuVoiceById } from './vieneu-voices';
import { ORT_WASM_BASE } from '@/lib/vieneu/constants';

const PINNED_COMMIT = '88ecc7a9a0484c0d5bd274ba33b7117837532144';
const HF_BASE_URL = `https://huggingface.co/duyquangnvx/vieneu-web-models/resolve/${PINNED_COMMIT}`;
const CACHE_NAME = 'vieneu-v3-turbo-88ecc7a9';

export interface VieNeuEngineProgress {
  status: 'idle' | 'downloading' | 'initializing' | 'ready' | 'synthesizing' | 'error';
  message: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
}

interface VieNeuConfig {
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
  text_vocab_size: number;
  unk_token_id?: number;
  audio_sample_rate?: number;
}

interface HeadsMeta {
  text_emb: { offset: number; shape: [number, number] };
  xvec_w: { offset: number; shape: [number, number] };
  xvec_b: { offset: number; shape: [number] };
  xvec_ln_w: { offset: number; shape: [number] };
  xvec_ln_b: { offset: number; shape: [number] };
  xvec_ln_eps: number;
}

interface VoiceFileEntry {
  name: string;
  description: string;
  speakerEmbedding: number[];
  referenceCodes: number[][];
}

interface VoicesJson {
  defaultVoice: string;
  voices: VoiceFileEntry[];
}

interface CodecStreamSpec {
  transformer_offsets: Array<{
    input_name: string;
    output_name: string;
    shape: number[];
  }>;
  attention_caches: Array<{
    offset_input_name: string;
    offset_output_name: string;
    cached_keys_input_name: string;
    cached_keys_output_name: string;
    cached_values_input_name: string;
    cached_values_output_name: string;
    cached_positions_input_name: string;
    cached_positions_output_name: string;
    offset_shape: number[];
    cache_shape: number[];
    positions_shape: number[];
  }>;
}

interface CodecMetaJson {
  codec_config?: { sample_rate?: number };
  streaming_decode?: CodecStreamSpec;
}

interface ManifestFile {
  name: string;
  bytes: number;
  tier: string;
}

interface ManifestJson {
  files: ManifestFile[];
}

interface CachedVoicePrompt {
  anchor: Float32Array;
  refEmbeds: Float32Array;
  refFrames: number;
}

class ChannelRepHistory {
  private window: number;
  private queue: number[] = [];
  private counts = new Map<number, number>();

  constructor(window = 32) {
    this.window = window;
  }

  add(code: number) {
    this.queue.push(code);
    this.counts.set(code, (this.counts.get(code) ?? 0) + 1);
    if (this.queue.length > this.window) {
      const old = this.queue.shift()!;
      const cur = this.counts.get(old) ?? 0;
      if (cur <= 1) this.counts.delete(old);
      else this.counts.set(old, cur - 1);
    }
  }

  seenKeys(): IterableIterator<number> {
    return this.counts.keys();
  }
}

function sampleFromLogits(
  logitsInput: Float32Array,
  temperature: number,
  topK: number,
  topP: number,
  repPen: number,
  hist: ChannelRepHistory
): number {
  const V = logitsInput.length;
  const logits = new Float32Array(logitsInput);

  if (repPen !== 1.0) {
    for (const idx of hist.seenKeys()) {
      const val = logits[idx];
      logits[idx] = val < 0 ? val * repPen : val / repPen;
    }
  }

  if (temperature <= 0) {
    let bestIdx = 0;
    let bestVal = logits[0];
    for (let i = 1; i < V; i++) {
      if (logits[i] > bestVal) {
        bestVal = logits[i];
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  // Pick top-k indices cleanly
  const k = topK > 0 && topK < V ? topK : V;
  const indices = new Array<number>(V);
  for (let i = 0; i < V; i++) indices[i] = i;
  indices.sort((a, b) => logits[b] - logits[a]);
  const candIndices = indices.slice(0, k);

  const maxLogit = logits[candIndices[0]];
  const probs = new Float32Array(k);
  let sumExp = 0;
  for (let i = 0; i < k; i++) {
    const p = Math.exp((logits[candIndices[i]] - maxLogit) / temperature);
    probs[i] = p;
    sumExp += p;
  }
  for (let i = 0; i < k; i++) {
    probs[i] /= sumExp;
  }

  // Nucleus (top-p) filter
  let activeCount = k;
  if (topP < 1.0) {
    let cum = 0;
    for (let i = 0; i < k; i++) {
      if (cum >= topP && i > 0) {
        activeCount = i;
        break;
      }
      cum += probs[i];
    }
  }

  let activeSum = 0;
  for (let i = 0; i < activeCount; i++) activeSum += probs[i];
  const r = Math.random() * activeSum;
  let acc = 0;
  for (let i = 0; i < activeCount; i++) {
    acc += probs[i];
    if (r <= acc) return candIndices[i];
  }
  return candIndices[0];
}

export function encodeWavBlob(samples: Float32Array, sampleRate: number): Blob {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

class VieNeuBrowserEngine {
  private ort: typeof OrtTypes | null = null;
  private config!: VieNeuConfig;
  private tokenizer!: VieNeuTokenizer;
  private seapDict!: SeapPhonemeDict;
  private voicesByName = new Map<string, VoiceFileEntry>();
  private defaultVoiceName = 'Hải Đăng';

  private textEmb!: Float32Array;
  private xvecW!: Float32Array;
  private xvecB!: Float32Array;
  private xvecLnW!: Float32Array;
  private xvecLnB!: Float32Array;
  private xvecLnEps = 1e-5;

  private codecMeta!: CodecMetaJson;
  private sessPrefill!: OrtTypes.InferenceSession;
  private sessDecode!: OrtTypes.InferenceSession;
  private sessAcoustic!: OrtTypes.InferenceSession;
  private sessCodecStep!: OrtTypes.InferenceSession;
  private codecOutNames: string[] = [];
  private audioHeads: OrtTypes.InferenceSession[] = [];

  private voicePromptCache = new Map<string, CachedVoicePrompt>();
  private zeroVecTensor: OrtTypes.Tensor | null = null;
  private dummyZeroCodeTensor: OrtTypes.Tensor | null = null;

  private ready = false;
  private initPromise: Promise<void> | null = null;
  private listeners = new Set<(p: VieNeuEngineProgress) => void>();
  private progress: VieNeuEngineProgress = {
    status: 'idle',
    message: 'Chưa tải mô hình VieNeu-TTS v3 Turbo',
    loadedBytes: 0,
    totalBytes: 0,
    percent: 0,
  };

  // Serialize ONNX session invocations to avoid concurrent KV/session collisions
  private synthQueue: Promise<unknown> = Promise.resolve();

  subscribe(listener: (p: VieNeuEngineProgress) => void): () => void {
    this.listeners.add(listener);
    listener(this.progress);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getProgress(): VieNeuEngineProgress {
    return this.progress;
  }

  private emit(patch: Partial<VieNeuEngineProgress>) {
    this.progress = { ...this.progress, ...patch };
    for (const cb of this.listeners) {
      cb(this.progress);
    }
  }

  private async fetchCachedArrayBuffer(
    filename: string,
    cache: Cache | null,
    onBytesDelta: (bytes: number) => void
  ): Promise<ArrayBuffer> {
    const url = `${HF_BASE_URL}/${filename}`;
    if (cache) {
      const hit = await cache.match(url);
      if (hit) {
        const buf = await hit.arrayBuffer();
        onBytesDelta(buf.byteLength);
        return buf;
      }
    }

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Không thể tải tệp mô hình ${filename} (HTTP ${res.status}).`);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      const buf = await res.arrayBuffer();
      onBytesDelta(buf.byteLength);
      if (cache) {
        await cache.put(
          url,
          new Response(buf, {
            headers: { 'Content-Type': 'application/octet-stream' },
          })
        );
      }
      return buf;
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
        onBytesDelta(value.byteLength);
      }
    }

    const combined = new Uint8Array(total);
    let offset = 0;
    for (const ch of chunks) {
      combined.set(ch, offset);
      offset += ch.byteLength;
    }

    if (cache) {
      try {
        await cache.put(
          url,
          new Response(combined.buffer, {
            headers: { 'Content-Type': 'application/octet-stream' },
          })
        );
      } catch {
        // Ignore browser storage quota errors; keep in-memory buffer
      }
    }

    return combined.buffer;
  }

  async ensureInitialized(): Promise<void> {
    if (this.ready) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this._initialize().catch((err) => {
      this.initPromise = null;
      this.ready = false;
      this.emit({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Không thể khởi tạo VieNeu-TTS trên trình duyệt.',
      });
      throw err;
    });

    return this.initPromise;
  }

  private async _initialize(): Promise<void> {
    if (typeof window === 'undefined') {
      throw new Error('VieNeu-TTS chỉ chạy trên trình duyệt client.');
    }

    this.emit({
      status: 'downloading',
      message: 'Đang kết nối kho mô hình VieNeu-TTS v3 Turbo (GitHub)...',
      loadedBytes: 0,
      totalBytes: 256 * 1024 * 1024,
      percent: 0,
    });

    const ort = await import('onnxruntime-web/wasm');
    // File wasm của ONNX runtime lấy từ CDN (cùng nguồn với lib/vieneu), không đặt trong repo.
    ort.env.wasm.wasmPaths = ORT_WASM_BASE;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.simd = true;
    ort.env.logLevel = 'warning';
    this.ort = ort;

    const cache =
      typeof caches !== 'undefined' ? await caches.open(CACHE_NAME) : null;

    // Fetch manifest to know exact total download size
    const manifestRes = await fetch(`${HF_BASE_URL}/manifest.json`);
    if (!manifestRes.ok) {
      throw new Error('Không thể tải manifest mô hình VieNeu-TTS.');
    }
    const manifest = (await manifestRes.json()) as ManifestJson;

    const requiredNames = new Set<string>([
      'config.json',
      'tokenizer.json',
      'voices.json',
      'heads.json',
      'heads.bin',
      'codec_browser_onnx_meta.json',
      'sea_g2p.bin',
      'vieneu_backbone_shared.data',
      'vieneu_prefill.onnx',
      'vieneu_decode_step.onnx',
      'vieneu_acoustic_cached.onnx',
      'moss_audio_tokenizer_decode_shared.data',
      'moss_audio_tokenizer_decode_step.onnx',
      ...Array.from({ length: 16 }, (_, i) => `audio_head_${i}.onnx`),
    ]);

    const totalBytes = manifest.files
      .filter((f) => requiredNames.has(f.name))
      .reduce((sum, f) => sum + f.bytes, 0);

    let loadedBytes = 0;
    const onDelta = (delta: number, label: string) => {
      loadedBytes += delta;
      const pct = totalBytes
        ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
        : 0;
      const mbLoaded = (loadedBytes / (1024 * 1024)).toFixed(0);
      const mbTotal = (totalBytes / (1024 * 1024)).toFixed(0);
      this.emit({
        status: 'downloading',
        message: `Đang tải ${label} (${mbLoaded}/${mbTotal} MB)...`,
        loadedBytes,
        totalBytes,
        percent: pct,
      });
    };

    const loadBuf = (name: string, label: string) =>
      this.fetchCachedArrayBuffer(name, cache, (d) => onDelta(d, label));

    // 1. Metadata, tokenizer, voices, heads, phonetic dictionary
    const [
      cfgBuf,
      tokBuf,
      voicesBuf,
      headsMetaBuf,
      headsBinBuf,
      codecMetaBuf,
      seapBuf,
    ] = await Promise.all([
      loadBuf('config.json', 'cấu hình'),
      loadBuf('tokenizer.json', 'tokenizer'),
      loadBuf('voices.json', '25 giọng mẫu'),
      loadBuf('heads.json', 'metadata'),
      loadBuf('heads.bin', 'trọng số embedding'),
      loadBuf('codec_browser_onnx_meta.json', 'codec metadata'),
      loadBuf('sea_g2p.bin', 'từ điển phát âm sea-g2p'),
    ]);

    const td = new TextDecoder('utf-8');
    this.config = JSON.parse(td.decode(cfgBuf)) as VieNeuConfig;
    this.tokenizer = new VieNeuTokenizer(
      JSON.parse(td.decode(tokBuf)),
      this.config.unk_token_id ?? 43
    );
    const voicesJson = JSON.parse(td.decode(voicesBuf)) as VoicesJson;
    this.defaultVoiceName = voicesJson.defaultVoice || 'Hải Đăng';
    this.voicesByName.clear();
    for (const v of voicesJson.voices) {
      this.voicesByName.set(v.name, v);
    }

    const headsMeta = JSON.parse(td.decode(headsMetaBuf)) as HeadsMeta;
    const sliceF32 = (offset: number, len: number) =>
      new Float32Array(headsBinBuf, offset, len);
    this.textEmb = sliceF32(
      headsMeta.text_emb.offset,
      headsMeta.text_emb.shape[0] * headsMeta.text_emb.shape[1]
    );
    this.xvecW = sliceF32(
      headsMeta.xvec_w.offset,
      headsMeta.xvec_w.shape[0] * headsMeta.xvec_w.shape[1]
    );
    this.xvecB = sliceF32(headsMeta.xvec_b.offset, headsMeta.xvec_b.shape[0]);
    this.xvecLnW = sliceF32(
      headsMeta.xvec_ln_w.offset,
      headsMeta.xvec_ln_w.shape[0]
    );
    this.xvecLnB = sliceF32(
      headsMeta.xvec_ln_b.offset,
      headsMeta.xvec_ln_b.shape[0]
    );
    this.xvecLnEps = headsMeta.xvec_ln_eps || 1e-5;

    this.codecMeta = JSON.parse(td.decode(codecMetaBuf)) as CodecMetaJson;
    this.seapDict = new SeapPhonemeDict(seapBuf);

    // 2. Download Backbone & Acoustic models + external data
    const [backboneDataBuf, prefillBuf, decodeBuf, acousticBuf] =
      await Promise.all([
        loadBuf('vieneu_backbone_shared.data', 'mô hình VieNeu-TTS'),
        loadBuf('vieneu_prefill.onnx', 'prefill graph'),
        loadBuf('vieneu_decode_step.onnx', 'decode graph'),
        loadBuf('vieneu_acoustic_cached.onnx', 'acoustic graph'),
      ]);

    const [codecDataBuf, codecStepBuf] = await Promise.all([
      loadBuf('moss_audio_tokenizer_decode_shared.data', 'MOSS audio codec'),
      loadBuf('moss_audio_tokenizer_decode_step.onnx', 'codec graph'),
    ]);

    const headBufs: ArrayBuffer[] = [];
    for (let ch = 0; ch < this.config.n_vq; ch++) {
      headBufs.push(
        await loadBuf(`audio_head_${ch}.onnx`, `audio head ${ch + 1}/${this.config.n_vq}`)
      );
    }

    this.emit({
      status: 'initializing',
      message: 'Đang khởi tạo ONNX Runtime Web (WASM)...',
      loadedBytes: totalBytes,
      totalBytes,
      percent: 99,
    });

    const backboneBytes = new Uint8Array(backboneDataBuf);
    const backboneExt: OrtTypes.InferenceSession.SessionOptions = {
      executionProviders: ['wasm'],
      externalData: [
        { path: 'vieneu_backbone_shared.data', data: backboneBytes },
      ],
    };

    this.sessPrefill = await ort.InferenceSession.create(prefillBuf, backboneExt);
    this.sessDecode = await ort.InferenceSession.create(decodeBuf, backboneExt);
    this.sessAcoustic = await ort.InferenceSession.create(acousticBuf, backboneExt);

    const codecBytes = new Uint8Array(codecDataBuf);
    this.sessCodecStep = await ort.InferenceSession.create(codecStepBuf, {
      executionProviders: ['wasm'],
      externalData: [
        { path: 'moss_audio_tokenizer_decode_shared.data', data: codecBytes },
      ],
    });
    this.codecOutNames = [...this.sessCodecStep.outputNames];

    this.audioHeads = [];
    for (let ch = 0; ch < this.config.n_vq; ch++) {
      this.audioHeads.push(
        await ort.InferenceSession.create(headBufs[ch], {
          executionProviders: ['wasm'],
        })
      );
    }

    this.zeroVecTensor = new ort.Tensor(
      'float32',
      new Float32Array(this.config.hidden_size),
      [1, this.config.hidden_size]
    );
    this.dummyZeroCodeTensor = new ort.Tensor(
      'int32',
      new Int32Array([0]),
      [1]
    );

    this.ready = true;
    this.emit({
      status: 'ready',
      message: 'VieNeu-TTS v3 Turbo (GitHub · Client-side) đã sẵn sàng',
      loadedBytes: totalBytes,
      totalBytes,
      percent: 100,
    });
  }

  private computeSpeakerAnchor(speakerEmb: number[]): Float32Array {
    const H = this.config.hidden_size;
    const D = speakerEmb.length;
    const proj = new Float32Array(H);

    let sum = 0;
    for (let i = 0; i < H; i++) {
      let acc = this.xvecB[i];
      const rowOffset = i * D;
      for (let j = 0; j < D; j++) {
        acc += this.xvecW[rowOffset + j] * speakerEmb[j];
      }
      proj[i] = acc;
      sum += acc;
    }

    const mean = sum / H;
    let varSum = 0;
    for (let i = 0; i < H; i++) {
      const diff = proj[i] - mean;
      varSum += diff * diff;
    }
    const invStd = 1 / Math.sqrt(varSum / H + this.xvecLnEps);
    const out = new Float32Array(H);
    for (let i = 0; i < H; i++) {
      out[i] = ((proj[i] - mean) * invStd) * this.xvecLnW[i] + this.xvecLnB[i];
    }
    return out;
  }

  private async getOrBuildVoicePrompt(
    voiceName: string
  ): Promise<CachedVoicePrompt> {
    const entry =
      this.voicesByName.get(voiceName) ??
      this.voicesByName.get(this.defaultVoiceName) ??
      Array.from(this.voicesByName.values())[0];

    if (!entry) {
      throw new Error('Không tìm thấy giọng đọc VieNeu.');
    }

    const cached = this.voicePromptCache.get(entry.name);
    if (cached) return cached;

    const ort = this.ort!;
    const H = this.config.hidden_size;
    const nVq = this.config.n_vq;
    const audioPad = this.config.audio_pad_token_id;
    const refSlot = this.config.audio_ref_slot_token_id;
    const anchor = this.computeSpeakerAnchor(entry.speakerEmbedding);

    const refCodes = entry.referenceCodes;
    const T_ref = refCodes.length;
    const refEmbeds = new Float32Array(T_ref * H);

    const refSlotOffset = refSlot * H;
    for (let t = 0; t < T_ref; t++) {
      const dstOffset = t * H;
      for (let d = 0; d < H; d++) {
        refEmbeds[dstOffset + d] = this.textEmb[refSlotOffset + d] + anchor[d];
      }
    }

    for (let ch = 0; ch < nVq; ch++) {
      const chCodes = new Int32Array(T_ref);
      const validMask = new Uint8Array(T_ref);
      for (let t = 0; t < T_ref; t++) {
        const c = refCodes[t][ch];
        if (c !== audioPad && c >= 0 && c < 1024) {
          chCodes[t] = c;
          validMask[t] = 1;
        } else {
          chCodes[t] = 0;
          validMask[t] = 0;
        }
      }

      const res = await this.audioHeads[ch].run({
        vec: this.zeroVecTensor!,
        code: new ort.Tensor('int32', chCodes, [T_ref]),
      });
      const embT = res.embT.data as Float32Array; // [768, T_ref]
      for (let d = 0; d < H; d++) {
        const srcBase = d * T_ref;
        for (let t = 0; t < T_ref; t++) {
          if (validMask[t]) {
            refEmbeds[t * H + d] += embT[srcBase + t];
          }
        }
      }
      res.logits.dispose();
      res.embT.dispose();
    }

    const promptData: CachedVoicePrompt = { anchor, refEmbeds, refFrames: T_ref };
    this.voicePromptCache.set(entry.name, promptData);
    return promptData;
  }

  private async decodeCodes(frames: number[][]): Promise<Float32Array> {
    const ort = this.ort!;
    const spec = this.codecMeta.streaming_decode;
    if (!spec || frames.length === 0) {
      return new Float32Array(0);
    }

    const state: Record<string, OrtTypes.Tensor> = {};
    for (const t of spec.transformer_offsets) {
      const size = t.shape.reduce((a, b) => a * b, 1);
      state[t.input_name] = new ort.Tensor('int32', new Int32Array(size), t.shape);
    }
    for (const a of spec.attention_caches) {
      const offSize = a.offset_shape.reduce((x, y) => x * y, 1);
      const cacheSize = a.cache_shape.reduce((x, y) => x * y, 1);
      const posSize = a.positions_shape.reduce((x, y) => x * y, 1);
      state[a.offset_input_name] = new ort.Tensor(
        'int32',
        new Int32Array(offSize),
        a.offset_shape
      );
      state[a.cached_keys_input_name] = new ort.Tensor(
        'float32',
        new Float32Array(cacheSize),
        a.cache_shape
      );
      state[a.cached_values_input_name] = new ort.Tensor(
        'float32',
        new Float32Array(cacheSize),
        a.cache_shape
      );
      const posArr = new Int32Array(posSize).fill(-1);
      state[a.cached_positions_input_name] = new ort.Tensor(
        'int32',
        posArr,
        a.positions_shape
      );
    }

    const nVq = this.config.n_vq;
    const windowSize = 25;
    const chunks: Float32Array[] = [];
    let totalSamples = 0;

    for (let start = 0; start < frames.length; start += windowSize) {
      const slice = frames.slice(start, start + windowSize);
      const K = slice.length;
      const flat = new Int32Array(K * nVq);
      for (let t = 0; t < K; t++) {
        for (let ch = 0; ch < nVq; ch++) {
          flat[t * nVq + ch] = slice[t][ch];
        }
      }

      const codesTensor = new ort.Tensor('int32', flat, [1, K, nVq]);
      const codeLensTensor = new ort.Tensor('int32', new Int32Array([K]), [1]);
      const feed: Record<string, OrtTypes.Tensor> = {
        ...state,
        audio_codes: codesTensor,
        audio_code_lengths: codeLensTensor,
      };

      const outs = await this.sessCodecStep.run(feed);
      codesTensor.dispose();
      codeLensTensor.dispose();
      for (const t of spec.transformer_offsets) {
        state[t.input_name]?.dispose();
        state[t.input_name] = outs[t.output_name];
      }
      for (const a of spec.attention_caches) {
        state[a.offset_input_name]?.dispose();
        state[a.cached_keys_input_name]?.dispose();
        state[a.cached_values_input_name]?.dispose();
        state[a.cached_positions_input_name]?.dispose();

        state[a.offset_input_name] = outs[a.offset_output_name];
        state[a.cached_keys_input_name] = outs[a.cached_keys_output_name];
        state[a.cached_values_input_name] = outs[a.cached_values_output_name];
        state[a.cached_positions_input_name] = outs[a.cached_positions_output_name];
      }

      const audioTensor = outs.audio;
      const audioLenTensor = outs.audio_lengths;
      const validLen = Number((audioLenTensor.data as Int32Array)[0]);
      const stereoData = audioTensor.data as Float32Array;
      const dims = audioTensor.dims; // [1, 2, S]
      const stride = Number(dims[2] ?? validLen);
      const mono = new Float32Array(validLen);
      for (let i = 0; i < validLen; i++) {
        mono[i] = 0.5 * (stereoData[i] + stereoData[stride + i]);
      }
      chunks.push(mono);
      totalSamples += validLen;

      audioTensor.dispose();
      audioLenTensor.dispose();
      await new Promise((r) => setTimeout(r, 0));
    }

    for (const key of Object.keys(state)) {
      state[key]?.dispose();
    }
    void this.codecOutNames;

    const merged = new Float32Array(totalSamples);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    return merged;
  }

  private async _synthesizeInternal(
    text: string,
    voiceId: string
  ): Promise<string> {
    await this.ensureInitialized();
    const ort = this.ort!;
    const preset = getVieNeuVoiceById(voiceId);

    this.emit({
      status: 'synthesizing',
      message: `Đang tạo giọng ${preset.vieneuName}...`,
    });

    const phonemes = phonemizeTextWithEmotions(this.seapDict, text);
    const phoneIds = this.tokenizer.encode(phonemes || '.');
    const maxNewFrames = maxExpectedFrames(phonemes);

    const H = this.config.hidden_size;
    const L = this.config.num_hidden_layers;
    const L_loc = this.config.local_num_hidden_layers ?? 1;
    const nH_loc = this.config.local_num_attention_heads ?? 8;
    const hd_loc = H / nH_loc;
    const nVq = this.config.n_vq;
    const styleId = this.config.default_style_token_id ?? 16;
    const tps = this.config.text_prompt_start_token_id;
    const tpe = this.config.text_prompt_end_token_id;
    const sgs = this.config.speech_generation_start_token_id;
    const eosSpeech = this.config.speech_generation_end_token_id;

    const voicePrompt = await this.getOrBuildVoicePrompt(preset.vieneuName);
    const { anchor, refEmbeds, refFrames } = voicePrompt;

    const textIds = [styleId, tps, ...phoneIds, tpe];
    const T_text = textIds.length;
    const T_total = T_text + refFrames;

    const promptEmbeds = new Float32Array(T_total * H);
    for (let t = 0; t < T_text; t++) {
      const srcBase = textIds[t] * H;
      const dstBase = t * H;
      for (let d = 0; d < H; d++) {
        promptEmbeds[dstBase + d] = this.textEmb[srcBase + d] + anchor[d];
      }
    }
    promptEmbeds.set(refEmbeds, T_text * H);

    const preInput = new ort.Tensor('float32', promptEmbeds, [1, T_total, H]);
    const preOut = await this.sessPrefill.run({ inputs_embeds: preInput });
    preInput.dispose();

    const preHidden = preOut.hidden.data as Float32Array;
    let h = new Float32Array(
      preHidden.subarray((T_total - 1) * H, T_total * H)
    );
    preOut.hidden.dispose();

    let pastK: OrtTypes.Tensor[] = [];
    let pastV: OrtTypes.Tensor[] = [];
    for (let i = 0; i < L; i++) {
      pastK.push(preOut[`present_k_${i}`]);
      pastV.push(preOut[`present_v_${i}`]);
    }

    const hist = Array.from({ length: nVq }, () => new ChannelRepHistory(32));
    const sgsOffset = sgs * H;
    const textVocab = this.config.text_vocab_size;
    const frames: number[][] = [];

    try {
      for (let t = 0; t < maxNewFrames; t++) {
        // Acoustic step 0: [h, text_emb[sgs]]
        const tok01 = new Float32Array(2 * H);
        tok01.set(h, 0);
        tok01.set(this.textEmb.subarray(sgsOffset, sgsOffset + H), H);

        const emptyAcPast = new ort.Tensor(
          'float32',
          new Float32Array(0),
          [1, nH_loc, 0, hd_loc]
        );
        const pos01 = new ort.Tensor(
          'int64',
          BigInt64Array.from([BigInt(0), BigInt(1)]),
          [1, 2]
        );

        const tok01Tensor = new ort.Tensor('float32', tok01, [1, 2, H]);
        let acOut = await this.sessAcoustic.run({
          token_emb: tok01Tensor,
          position_ids: pos01,
          past_k_0: emptyAcPast,
          past_v_0: emptyAcPast,
        });
        tok01Tensor.dispose();
        pos01.dispose();
        emptyAcPast.dispose();

        const acHidden0 = acOut.hidden.data as Float32Array;
        const slot0 = acHidden0.subarray(0, H);
        const slot1 = new Float32Array(acHidden0.subarray(H, 2 * H));
        acOut.hidden.dispose();

        // Check EOS from slot0 @ text_emb.T
        let bestTextId = 0;
        let bestTextLogit = -Infinity;
        for (let v = 0; v < textVocab; v++) {
          let dot = 0;
          const base = v * H;
          for (let d = 0; d < H; d++) {
            dot += slot0[d] * this.textEmb[base + d];
          }
          if (dot > bestTextLogit) {
            bestTextLogit = dot;
            bestTextId = v;
          }
        }
        const eos = bestTextId === eosSpeech;

        // Sample channel 0
        let acPk: OrtTypes.Tensor[] = [];
        let acPv: OrtTypes.Tensor[] = [];
        for (let i = 0; i < L_loc; i++) {
          acPk.push(acOut[`present_k_${i}`]);
          acPv.push(acOut[`present_v_${i}`]);
        }

        const slot1Tensor = new ort.Tensor('float32', slot1, [1, H]);
        const head0LogitOut = await this.audioHeads[0].run({
          vec: slot1Tensor,
          code: this.dummyZeroCodeTensor!,
        });
        slot1Tensor.dispose();
        const code0 = sampleFromLogits(
          head0LogitOut.logits.data as Float32Array,
          0.8,
          25,
          0.95,
          1.2,
          hist[0]
        );
        hist[0].add(code0);
        head0LogitOut.logits.dispose();
        head0LogitOut.embT.dispose();

        const codes = [code0];
        const nextDecodeEmbed = new Float32Array(H);
        for (let d = 0; d < H; d++) {
          nextDecodeEmbed[d] = this.textEmb[sgsOffset + d] + anchor[d];
        }

        const code0Tensor = new ort.Tensor('int32', new Int32Array([code0]), [1]);
        let prevEmbTensor = await this.audioHeads[0].run({
          vec: this.zeroVecTensor!,
          code: code0Tensor,
        });
        code0Tensor.dispose();
        prevEmbTensor.logits.dispose();
        let prevEmbData = new Float32Array(prevEmbTensor.embT.data as Float32Array);
        prevEmbTensor.embT.dispose();
        for (let d = 0; d < H; d++) nextDecodeEmbed[d] += prevEmbData[d];

        for (let ch = 1; ch < nVq; ch++) {
          const acPos = new ort.Tensor(
            'int64',
            BigInt64Array.from([BigInt(ch + 1)]),
            [1, 1]
          );
          const acFeed: Record<string, OrtTypes.Tensor> = {
            token_emb: new ort.Tensor('float32', prevEmbData, [1, 1, H]),
            position_ids: acPos,
          };
          for (let i = 0; i < L_loc; i++) {
            acFeed[`past_k_${i}`] = acPk[i];
            acFeed[`past_v_${i}`] = acPv[i];
          }

          acOut = await this.sessAcoustic.run(acFeed);
          acPos.dispose();
          acFeed.token_emb.dispose();
          for (let i = 0; i < L_loc; i++) {
            acPk[i].dispose();
            acPv[i].dispose();
          }
          acPk = [];
          acPv = [];
          for (let i = 0; i < L_loc; i++) {
            acPk.push(acOut[`present_k_${i}`]);
            acPv.push(acOut[`present_v_${i}`]);
          }

          const chVec = new Float32Array(acOut.hidden.data as Float32Array);
          acOut.hidden.dispose();
          const chVecTensor = new ort.Tensor('float32', chVec, [1, H]);
          const chLogitOut = await this.audioHeads[ch].run({
            vec: chVecTensor,
            code: this.dummyZeroCodeTensor!,
          });
          chVecTensor.dispose();

          const codeCh = sampleFromLogits(
            chLogitOut.logits.data as Float32Array,
            0.8,
            25,
            0.95,
            1.2,
            hist[ch]
          );
          hist[ch].add(codeCh);
          codes.push(codeCh);
          chLogitOut.logits.dispose();
          chLogitOut.embT.dispose();

          const codeChTensor = new ort.Tensor(
            'int32',
            new Int32Array([codeCh]),
            [1]
          );
          prevEmbTensor = await this.audioHeads[ch].run({
            vec: this.zeroVecTensor!,
            code: codeChTensor,
          });
          codeChTensor.dispose();
          prevEmbTensor.logits.dispose();
          prevEmbData = new Float32Array(prevEmbTensor.embT.data as Float32Array);
          prevEmbTensor.embT.dispose();
          for (let d = 0; d < H; d++) nextDecodeEmbed[d] += prevEmbData[d];
        }

        for (let i = 0; i < L_loc; i++) {
          acPk[i].dispose();
          acPv[i].dispose();
        }

        frames.push(codes);
        if (eos) break;

        // Main backbone decode step
        const decPos = new ort.Tensor(
          'int64',
          BigInt64Array.from([BigInt(T_total + t)]),
          [1, 1]
        );
        const decEmbedTensor = new ort.Tensor(
          'float32',
          nextDecodeEmbed,
          [1, 1, H]
        );
        const decFeed: Record<string, OrtTypes.Tensor> = {
          inputs_embeds: decEmbedTensor,
          position_ids: decPos,
        };
        for (let i = 0; i < L; i++) {
          decFeed[`past_k_${i}`] = pastK[i];
          decFeed[`past_v_${i}`] = pastV[i];
        }

        const decOut = await this.sessDecode.run(decFeed);
        decPos.dispose();
        decEmbedTensor.dispose();
        for (let i = 0; i < L; i++) {
          pastK[i].dispose();
          pastV[i].dispose();
        }
        pastK = [];
        pastV = [];
        for (let i = 0; i < L; i++) {
          pastK.push(decOut[`present_k_${i}`]);
          pastV.push(decOut[`present_v_${i}`]);
        }

        h = new Float32Array(decOut.hidden.data as Float32Array);
        decOut.hidden.dispose();

        if (t % 3 === 2) {
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    } finally {
      for (let i = 0; i < pastK.length; i++) {
        pastK[i]?.dispose();
        pastV[i]?.dispose();
      }
    }

    const wavSamples = await this.decodeCodes(frames);
    const sampleRate =
      this.codecMeta.codec_config?.sample_rate ??
      this.config.audio_sample_rate ??
      48000;
    const blob = encodeWavBlob(wavSamples, sampleRate);

    this.emit({
      status: 'ready',
      message: 'VieNeu-TTS v3 Turbo (GitHub · Client-side) đã sẵn sàng',
      percent: 100,
    });

    return URL.createObjectURL(blob);
  }

  synthesizeSpeech(text: string, voiceId: string): Promise<string> {
    const task = this.synthQueue.then(() =>
      this._synthesizeInternal(text, voiceId)
    );
    this.synthQueue = task.catch(() => {});
    return task;
  }

  async clearCache(): Promise<void> {
    if (typeof caches !== 'undefined') {
      await caches.delete(CACHE_NAME);
    }
    this.voicePromptCache.clear();
    this.ready = false;
    this.initPromise = null;
    this.emit({
      status: 'idle',
      message: 'Đã xóa cache mô hình VieNeu trên trình duyệt',
      loadedBytes: 0,
      totalBytes: 0,
      percent: 0,
    });
  }
}

export const vieneuBrowserEngine = new VieNeuBrowserEngine();
