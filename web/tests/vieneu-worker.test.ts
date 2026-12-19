import { check } from './assert.ts';
import { VieNeuEngine, SynthesisCancelledError, type ModelRunner, type Tensor, type VieNeuConfig, type VieNeuHeads } from '../lib/vieneu/engine.ts';
import { type G2PBackend } from '../lib/vieneu/phonemize.ts';
import { type VoiceCatalog } from '../lib/vieneu/voices.ts';
import { createWorkerHost, type EngineLoader } from '../lib/vieneu/worker-host.ts';
import type { WorkerResponse } from '../lib/vieneu/worker-protocol.ts';

/* ───────────── Model giả đủ để chạy luồng sinh ───────────── */

const H = 4;
const NVQ = 2;
const VA = 5;
const VT = 10;
const EOS = 9;
const PAD = 4;

function f32(values: number[], shape: number[]) {
  return { shape, data: Float32Array.from(values) };
}

interface FakeHooks {
  onPrefill?: () => void;
  onDecode?: () => void;
}

/**
 * Engine giả không bao giờ phát EOS, nên mỗi lần sinh chạy đến trần frame.
 * Dùng để kiểm tra việc huỷ giữa chừng.
 */
function makeFakeEngine(hooks: FakeHooks = {}): VieNeuEngine {
  const config: VieNeuConfig = {
    n_vq: NVQ,
    hidden_size: H,
    num_hidden_layers: 1,
    local_num_hidden_layers: 1,
    local_num_attention_heads: 1,
    audio_pad_token_id: PAD,
    text_prompt_start_token_id: 6,
    text_prompt_end_token_id: 7,
    speech_generation_start_token_id: 8,
    speech_generation_end_token_id: EOS,
    audio_ref_slot_token_id: 5,
    default_style_token_id: 3,
  };
  const heads: VieNeuHeads = {
    text_emb: f32(new Array(VT * H).fill(0), [VT, H]),
    audio_emb: f32(new Array(NVQ * VA * H).fill(0.01), [NVQ, VA, H]),
    xvec_w: f32(new Array(H * 3).fill(0.1), [H, 3]),
    xvec_b: f32([0, 0, 0, 0], [H]),
    xvec_ln_w: f32([1, 1, 1, 1], [H]),
    xvec_ln_b: f32([0, 0, 0, 0], [H]),
    xvec_ln_eps: f32([1e-5], []),
  };

  const catalog: VoiceCatalog = {
    default_voice: 'Test',
    presets: {
      Test: {
        description: 'thử',
        gender: 'female',
        region: 'Bắc',
        style: 'tu_nhien',
        speaker_emb: [0.2, 0.1, -0.3],
        codes: [[1, 2]],
      },
    },
  };

  const emptyPast = () => ({ type: 'float32' as const, data: new Float32Array(0), dims: [1, 1, 0, H] });
  const prefill: ModelRunner = {
    async run(feeds) {
      hooks.onPrefill?.();
      const T = feeds.inputs_embeds.dims[1];
      return [{ type: 'float32', data: new Float32Array(T * H), dims: [1, T, H] }, emptyPast(), emptyPast()];
    },
  };
  const decodeStep: ModelRunner = {
    async run(feeds) {
      hooks.onDecode?.();
      return [{ type: 'float32', data: new Float32Array(H), dims: [1, 1, H] }, feeds.past_k_0, feeds.past_v_0];
    },
  };
  const acoustic: ModelRunner = {
    async run(feeds) {
      const tokens = feeds.token_emb.dims[1];
      return [{ type: 'float32', data: new Float32Array(tokens * H), dims: [1, tokens, H] }, emptyPast(), emptyPast()];
    },
  };
  const codecDecode: ModelRunner = {
    async run(feeds) {
      const S = feeds.audio_codes.dims[1] * 4;
      return [{ type: 'float32', data: new Float32Array(S).fill(0.1), dims: [1, 1, S] }] as Tensor[];
    },
  };
  const g2p: G2PBackend = { phonemize: (t) => t, puncNorm: (t) => t };

  return new VieNeuEngine({
    config,
    heads,
    encodePhonemes: (p) => Array.from(p).map((_, i) => i % 3),
    models: { prefill, decodeStep, acoustic, codecDecode },
    g2p,
    catalog,
  });
}

/* ───────────── Huỷ trong engine ───────────── */

async function testEngineCancelMidway() {
  console.log('  • engine: huỷ giữa chừng dừng ngay frame kế tiếp');
  let decodes = 0;
  const engine = makeFakeEngine({ onDecode: () => decodes++ });
  let threw: unknown = null;
  try {
    await engine.synthesize('ab', 'Test', {
      maxNewFrames: 50,
      frameCap: false,
      rand: () => 0.5,
      shouldCancel: () => decodes >= 3,
    });
  } catch (err) {
    threw = err;
  }
  check(threw instanceof SynthesisCancelledError, 'huỷ giữa chừng phải ném SynthesisCancelledError');
  check((threw as Error).name === 'AbortError', 'lỗi huỷ có name = AbortError');
  check(decodes === 3, `huỷ đúng sau 3 bước decode, thực tế ${decodes}`);
}

async function testEngineCancelBeforeStart() {
  console.log('  • engine: huỷ trước khi chạy không gọi model nào');
  let prefills = 0;
  const engine = makeFakeEngine({ onPrefill: () => prefills++ });
  let threw = false;
  try {
    await engine.synthesize('ab', 'Test', { rand: () => 0.5, shouldCancel: () => true });
  } catch (err) {
    threw = err instanceof SynthesisCancelledError;
  }
  check(threw, 'huỷ trước khi chạy vẫn ném lỗi huỷ');
  check(prefills === 0, `không được gọi prefill, đã gọi ${prefills} lần`);
}

async function testEngineNoCancelCompletes() {
  console.log('  • engine: không huỷ thì hoàn tất như trước');
  const engine = makeFakeEngine();
  const result = await engine.synthesize('ab', 'Test', { rand: () => 0.5, frameCap: true });
  check(result.samples.length > 0 && result.sampleRate === 48000, 'sinh được âm thanh 48 kHz');
}

/* ───────────── Worker host: giao thức ───────────── */

interface Harness {
  messages: Array<{ msg: WorkerResponse; transfer: Transferable[] }>;
  loads: () => number;
  host: ReturnType<typeof createWorkerHost>;
}

function harness(loader: (count: number) => Promise<VieNeuEngine>): Harness {
  const messages: Harness['messages'] = [];
  let loadCount = 0;
  const wrapped: EngineLoader = (onProgress) => {
    loadCount++;
    onProgress('acoustic', 1, 2);
    return loader(loadCount);
  };
  const host = createWorkerHost((msg, transfer) => messages.push({ msg, transfer }), wrapped);
  return { messages, loads: () => loadCount, host };
}

const okLoader = (() => {
  // Một engine dùng chung cho các test, giống một worker giữ một engine.
  let engine: VieNeuEngine | null = null;
  return async () => {
    engine ??= makeFakeEngine();
    return engine;
  };
})();

async function testHostSynthProtocol() {
  console.log('  • worker host: luồng tải và tạo giọng gửi đúng message');
  const h = harness(() => okLoader());
  await h.host.handle({ type: 'synth', id: 7, text: 'ab', voiceId: 'Test', opts: {} });

  const types = h.messages.map((m) => m.msg.type);
  check(types.includes('load-progress'), 'phát tiến trình tải model');
  check(types.includes('load-ready'), 'báo tải model xong');
  check(types.includes('synth-progress'), 'phát tiến trình tạo giọng');
  const result = h.messages.find((m) => m.msg.type === 'synth-result');
  check(result !== undefined, 'có kết quả synth-result');
  if (result && result.msg.type === 'synth-result') {
    check(result.msg.id === 7, 'kết quả mang đúng id yêu cầu');
    const head = new TextDecoder().decode(new Uint8Array(result.msg.wav, 0, 4));
    check(head === 'RIFF', 'âm thanh trả về là WAV');
    check(result.transfer.length === 1 && result.transfer[0] === result.msg.wav, 'WAV được chuyển giao, không sao chép');
    check(result.msg.chunks === 1 && result.msg.voiceId === 'Test', 'metadata đúng');
  }
  const progressTags = h.messages.filter((m) => m.msg.type === 'synth-progress');
  check(progressTags.every((m) => m.msg.type === 'synth-progress' && m.msg.id === 7), 'tiến trình gắn đúng id');
}

async function testHostLoadsModelOnce() {
  console.log('  • worker host: model chỉ tải một lần qua nhiều lần tạo giọng');
  const h = harness(() => okLoader());
  for (let i = 0; i < 3; i++) {
    await h.host.handle({ type: 'synth', id: i + 1, text: 'ab', voiceId: 'Test', opts: {} });
  }
  check(h.loads() === 1, `loader chỉ được gọi 1 lần, thực tế ${h.loads()}`);
  const results = h.messages.filter((m) => m.msg.type === 'synth-result');
  check(results.length === 3, 'mỗi yêu cầu đều có kết quả');
}

async function testHostCancelBeforeWork() {
  console.log('  • worker host: cancel đến ngay sau synth thì dừng và không trả kết quả');
  const h = harness(() => okLoader());
  const pending = h.host.handle({ type: 'synth', id: 3, text: 'ab', voiceId: 'Test', opts: {} });
  await h.host.handle({ type: 'cancel', id: 3 });
  await pending;

  const errors = h.messages.filter((m) => m.msg.type === 'synth-error');
  check(errors.length === 1, 'đúng một synth-error');
  const err = errors[0]?.msg;
  check(err?.type === 'synth-error' && err.cancelled === true && err.id === 3, 'lỗi được đánh dấu là đã huỷ');
  check(!h.messages.some((m) => m.msg.type === 'synth-result'), 'không trả kết quả khi đã huỷ');
}

async function testHostCancelOnlyActive() {
  console.log('  • worker host: cancel cho yêu cầu đã xong không bị ghi nhớ mãi');
  const h = harness(() => okLoader());
  await h.host.handle({ type: 'synth', id: 5, text: 'ab', voiceId: 'Test', opts: {} });
  await h.host.handle({ type: 'cancel', id: 5 });
  // Yêu cầu mới trùng id không được bị huỷ do cancel cũ.
  await h.host.handle({ type: 'synth', id: 5, text: 'ab', voiceId: 'Test', opts: {} });
  const results = h.messages.filter((m) => m.msg.type === 'synth-result');
  check(results.length === 2, 'cancel muộn không ảnh hưởng yêu cầu sau');
}

async function testHostLoadErrorRetries() {
  console.log('  • worker host: lỗi tải báo rõ ràng và lần sau thử lại');
  let attempt = 0;
  const h = harness(async () => {
    attempt++;
    if (attempt === 1) throw new Error('Không tải được tokenizer.json (HTTP 503)');
    return okLoader();
  });
  await h.host.handle({ type: 'synth', id: 1, text: 'ab', voiceId: 'Test', opts: {} });
  const loadErr = h.messages.find((m) => m.msg.type === 'load-error');
  check(loadErr?.msg.type === 'load-error' && loadErr.msg.message.includes('HTTP 503'), 'load-error mang thông báo gốc');
  const synthErr = h.messages.find((m) => m.msg.type === 'synth-error');
  check(synthErr?.msg.type === 'synth-error' && synthErr.msg.cancelled === false, 'yêu cầu lỗi không bị coi là huỷ');

  await h.host.handle({ type: 'synth', id: 2, text: 'ab', voiceId: 'Test', opts: {} });
  check(h.loads() === 2, 'lần sau gọi lại loader để thử tải');
  check(h.messages.some((m) => m.msg.type === 'synth-result' && m.msg.id === 2), 'thử lại thành công');
}

export async function runVieneuWorkerTests() {
  console.log('\n--- VieNeu Web Worker (web) ---');
  await testEngineCancelMidway();
  await testEngineCancelBeforeStart();
  await testEngineNoCancelCompletes();
  await testHostSynthProtocol();
  await testHostLoadsModelOnce();
  await testHostCancelBeforeWork();
  await testHostCancelOnlyActive();
  await testHostLoadErrorRetries();
}
