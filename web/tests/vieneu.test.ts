import { check } from './assert.ts';
import { readFileSync } from 'fs';
import { join } from 'path';
import { maxExpectedFrames, syllableCount } from '../lib/vieneu/frames.ts';
import { ChannelWindow, RepetitionHistory, argmax, sampleCode } from '../lib/vieneu/sampling.ts';
import { encodeWav, concatWithGaps } from '../lib/vieneu/wav.ts';
import { emotionTagToken, phonemizeWithEmotions, SeaG2pWasm, type G2PBackend } from '../lib/vieneu/phonemize.ts';
import { parseNpz } from '../lib/vieneu/npz.ts';
import { splitForSpeech } from '../lib/vieneu/chunk.ts';
import { listVoices, resolveVoiceId, type VoiceCatalog } from '../lib/vieneu/voices.ts';
import { VieNeuEngine, type ModelRunner, type Tensor, type VieNeuConfig, type VieNeuHeads } from '../lib/vieneu/engine.ts';

/* ───────────── Tiện ích ───────────── */

function readJson<T>(relPath: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), relPath), 'utf8')) as T;
}

const parity = readJson<{
  maxFrames: Array<{ phonemes: string; frames: number }>;
  syllables: Array<{ phonemes: string; count: number }>;
}>('tests/fixtures/vieneu-parity.json');
const voicesJson = readJson<VoiceCatalog>('public/vieneu/voices.json');

function f32(values: number[], shape: number[]) {
  return { shape, data: Float32Array.from(values) };
}

/** Tạo zip không nén (method 0) chứa các entry, đủ để kiểm thử đọc npz. */
function makeStoredZip(entries: Record<string, Uint8Array>): ArrayBuffer {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, data] of Object.entries(entries)) {
    const nameBytes = enc.encode(name);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, 0, true); // method 0
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    parts.push(local, data);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    central.push(cd);
    offset += local.length + data.length;
  }
  const cdSize = central.reduce((a, b) => a + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, central.length, true);
  ev.setUint16(10, central.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  const all = [...parts, ...central, eocd];
  const total = all.reduce((a, b) => a + b.length, 0);
  const out = new Uint8Array(total);
  let p = 0;
  for (const chunk of all) {
    out.set(chunk, p);
    p += chunk.length;
  }
  return out.buffer;
}

function makeNpy(descr: string, shape: number[], body: Uint8Array): Uint8Array {
  const shapeText = shape.length === 0 ? '()' : `(${shape.join(', ')}${shape.length === 1 ? ',' : ''})`;
  let header = `{'descr': '${descr}', 'fortran_order': False, 'shape': ${shapeText}, }`;
  while ((10 + header.length + 1) % 16 !== 0) header += ' ';
  header += '\n';
  const hb = new TextEncoder().encode(header);
  const out = new Uint8Array(10 + hb.length + body.length);
  out.set([0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59, 1, 0], 0); // \x93NUMPY, v1.0
  new DataView(out.buffer).setUint16(8, hb.length, true);
  out.set(hb, 10);
  out.set(body, 10 + hb.length);
  return out;
}

/* ───────────── Giọng ───────────── */

function testVoices() {
  console.log('  • giọng: danh sách và alias');
  const catalog = voicesJson;
  const ids = Object.keys(catalog.presets);
  check(ids.length === 25, `phải có 25 giọng, có ${ids.length}`);
  for (const id of ids) {
    const p = catalog.presets[id];
    check(p.speaker_emb.length === 192, `${id}: speaker_emb phải 192 chiều`);
    check(p.codes.length > 0 && p.codes.every((row) => row.length === 16), `${id}: codes phải có 16 kênh`);
    check(p.gender === 'male' || p.gender === 'female', `${id}: giới tính không hợp lệ`);
  }
  check(catalog.presets[catalog.default_voice] !== undefined, 'giọng mặc định phải tồn tại');

  const sorted = listVoices(catalog);
  check(sorted.length === 25, 'listVoices trả đủ 25 giọng');
  const featured = sorted.filter((v) => v.featured !== null).map((v) => v.featured as number);
  check(featured.length === 10 && featured.every((f, i) => f === i + 1), 'mười giọng nổi bật đứng đầu theo thứ tự 1..10');
  check(sorted.slice(0, 10).every((v) => v.featured !== null), 'giọng nổi bật đứng trước giọng thường');

  check(resolveVoiceId('Minh Quân', catalog) === 'Hải Đăng', 'alias "Minh Quân" trỏ về Hải Đăng');
  check(resolveVoiceId('không-có', catalog) === catalog.default_voice, 'giọng lạ rơi về giọng mặc định');
  check(resolveVoiceId('Trúc Ly', catalog) === 'Trúc Ly', 'giọng hợp lệ được giữ nguyên');
}

/* ───────────── Đối chiếu với Python ───────────── */

function testParity() {
  console.log('  • khớp Python: trần frame, số âm tiết, thẻ emotion');
  for (const c of parity.maxFrames) {
    check(maxExpectedFrames(c.phonemes) === c.frames, `maxExpectedFrames(${JSON.stringify(c.phonemes)}) = ${c.frames}`);
  }
  for (const c of parity.syllables) {
    check(syllableCount(c.phonemes) === c.count, `syllableCount(${JSON.stringify(c.phonemes)}) = ${c.count}`);
  }
  check(emotionTagToken('[cười]') === '<|emotion_1|>', 'thẻ cười');
  check(emotionTagToken('[thở dài]') === '<|emotion_2|>', 'thẻ thở dài');
  check(emotionTagToken('[clear throat]') === '<|emotion_3|>', 'thẻ hắng giọng (en)');
  check(emotionTagToken('[lạ]') === null, 'thẻ không rõ thì không đổi');
  check(emotionTagToken('<|emotion_2|>') === '<|emotion_2|>', 'token có sẵn giữ nguyên');
}

/* ───────────── Phonemize có thẻ cảm xúc ───────────── */

function fakeG2P(): G2PBackend & { calls: Array<[string, boolean]> } {
  const calls: Array<[string, boolean]> = [];
  return {
    calls,
    phonemize(text, puncNorm) {
      calls.push([text, puncNorm]);
      return text.trim();
    },
    puncNorm(text) {
      return text;
    },
  };
}

function testEmotionFlow() {
  console.log('  • phonemize: chèn thẻ và dấu câu');
  const g = fakeG2P();
  const plain = phonemizeWithEmotions('Xin chào', g);
  check(plain === 'Xin chào' && g.calls[0][1] === true, 'không có thẻ: punc_norm bật');

  const g2 = fakeG2P();
  const out = phonemizeWithEmotions('Hết rồi [thở dài].', g2);
  check(out === 'Hết rồi <|emotion_2|>.', `dấu chấm dính vào thẻ: ${out}`);
  check(g2.calls.every(([, p]) => p === false), 'đoạn giữa thẻ không bật punc_norm');

  const g3 = fakeG2P();
  const out3 = phonemizeWithEmotions('[cười] ok', g3);
  check(out3 === '<|emotion_1|> ok', `thẻ đứng đầu: ${out3}`);
}

/* ───────────── WASM binding với bộ nhớ giả ───────────── */

function testWasmBinding() {
  console.log('  • binding WASM (ABI sg_*) với bộ nhớ giả');
  const memory = new WebAssembly.Memory({ initial: 1 });
  let heap = 1024;
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let lastErr = BigInt(0);
  const pack = (ptr: number, len: number) => (BigInt(ptr) << BigInt(32)) | BigInt(len);
  const write = (text: string) => {
    const data = enc.encode(text);
    const ptr = heap;
    heap += data.length;
    new Uint8Array(memory.buffer, ptr, data.length).set(data);
    return pack(ptr, data.length);
  };
  const exports = {
    memory,
    sg_alloc(len: number) {
      const p = heap;
      heap += len;
      return p;
    },
    sg_free() {},
    sg_init(_ptr: number, len: number) {
      return len > 0 ? 0 : -1;
    },
    sg_run(ptr: number, len: number, punc: number) {
      const text = dec.decode(new Uint8Array(memory.buffer, ptr, len));
      return write(`PH${punc}:${text}`);
    },
    sg_punc_norm(ptr: number, len: number) {
      return write(dec.decode(new Uint8Array(memory.buffer, ptr, len)) + '.');
    },
    sg_last_error() {
      return lastErr;
    },
  };
  const g2p = new SeaG2pWasm(exports as never);
  g2p.init(new Uint8Array([1, 2, 3]).buffer);
  check(g2p.phonemize('xin', true) === 'PH1:xin', 'sg_run nhận punc=true');
  check(g2p.phonemize('xin', false) === 'PH0:xin', 'sg_run nhận punc=false');
  check(g2p.puncNorm('hết') === 'hết.', 'sg_punc_norm trả về chuỗi đã xử lý');
  check(g2p.phonemize('', true) === '', 'chuỗi rỗng trả về rỗng');

  let threw = false;
  try {
    new SeaG2pWasm({ ...exports, sg_init: () => -2 } as never).init(new ArrayBuffer(4));
  } catch {
    threw = true;
  }
  check(threw, 'sg_init lỗi thì phải ném ngoại lệ');
}

/* ───────────── WAV, sampling, chia đoạn, npz ───────────── */

function testWav() {
  console.log('  • WAV');
  const wav = encodeWav(Float32Array.from([0, 1, -1, 2]), 48000);
  const v = new DataView(wav.buffer);
  const tag = (o: number) => String.fromCharCode(wav[o], wav[o + 1], wav[o + 2], wav[o + 3]);
  check(tag(0) === 'RIFF' && tag(8) === 'WAVE' && tag(36) === 'data', 'tiêu đề RIFF/WAVE/data');
  check(v.getUint32(24, true) === 48000 && v.getUint16(22, true) === 1 && v.getUint16(34, true) === 16, 'sample rate, mono, 16-bit');
  check(v.getUint32(40, true) === 8 && wav.length === 52, 'độ dài dữ liệu đúng');
  check(v.getInt16(44 + 2, true) === 32767 && v.getInt16(44 + 4, true) === -32768, 'chuẩn hoá và kẹp biên');
  const joined = concatWithGaps([Float32Array.from([1]), Float32Array.from([2])], [0.5], 4);
  // 0.5 s ở 4 Hz = 2 mẫu lặng giữa hai đoạn
  check(joined.length === 4 && joined[1] === 0 && joined[2] === 0 && joined[3] === 2, 'ghép đoạn có khoảng lặng');
}

function testSampling() {
  console.log('  • sampling');
  const logits = Float32Array.from([0.1, 2.0, 1.9, -1]);
  check(argmax(logits) === 1, 'argmax');
  check(sampleCode(logits, { temperature: 0, topK: 25, topP: 0.95, repetitionPenalty: 1 }, null) === 1, 'temperature 0 lấy argmax');

  const seq = [0.1, 0.9, 0.5, 0.99];
  let i = 0;
  const rnd = () => seq[(i++) % seq.length];
  const k1 = sampleCode(logits, { temperature: 1, topK: 1, topP: 1, repetitionPenalty: 1 }, null, rnd);
  check(k1 === 1, 'top_k = 1 luôn chọn mã lớn nhất');

  // softmax ≈ [0.475, 0.430, 0.071, 0.024]; top_p 0.3 chỉ giữ mã đầu (cộng dồn trước nó = 0)
  const tight = sampleCode(logits, { temperature: 1, topK: 0, topP: 0.3, repetitionPenalty: 1 }, null, () => 0.999);
  check(tight === 1, 'top_p nhỏ chỉ giữ mã đứng đầu');
  const wider = sampleCode(logits, { temperature: 1, topK: 0, topP: 0.5, repetitionPenalty: 1 }, null, () => 0.999);
  check(wider === 2, 'top_p 0.5 giữ hai mã đầu, mã thứ hai được chọn khi r ở cuối');

  // Phạt lặp: mã 0 đã dùng gần đây, logit dương bị chia cho 1.2 nên mã 1 thắng.
  const penal = sampleCode(Float32Array.from([2.0, 1.9]), { temperature: 0, topK: 0, topP: 1, repetitionPenalty: 1.2 }, [0]);
  check(penal === 1, 'phạt lặp đẩy mã đã dùng xuống');

  const w = new ChannelWindow(2);
  w.add(1);
  w.add(2);
  w.add(3);
  check(w.keys().sort().join(',') === '2,3', 'cửa sổ trượt bỏ mã cũ');
  const hist = new RepetitionHistory(2, 4);
  hist.channel(1).add(7);
  check(hist.channel(0).size === 0 && hist.channel(1).keys()[0] === 7, 'lịch sử theo từng kênh');
}

function testChunking() {
  console.log('  • chia đoạn');
  const chunks = splitForSpeech('Xin chào. Tạm biệt!\n\nĐoạn hai.');
  check(chunks.length === 2, `hai đoạn văn, có ${chunks.length}`);
  check(chunks[0].text === 'Xin chào. Tạm biệt!' && chunks[0].gapAfter === 'paragraph', 'đoạn đầu gộp câu và có khoảng lặng đoạn văn');
  check(chunks[1].gapAfter === 'none', 'đoạn cuối không có khoảng lặng');
  const long = splitForSpeech('a '.repeat(300));
  check(long.length >= 2 && long.every((c) => c.text.length <= 220), 'câu quá dài được cắt theo khoảng trắng');
  check(splitForSpeech('   \n  ').length === 0, 'văn bản rỗng không tạo đoạn');
}

async function testNpz() {
  console.log('  • đọc npz');
  const body = new Uint8Array(new Float32Array([1, 2, 3, 4, 5, 6]).buffer);
  const scalar = new Uint8Array(new Float64Array([0.5]).buffer);
  const zip = makeStoredZip({
    'text_emb.npy': makeNpy('<f4', [2, 3], body),
    'eps.npy': makeNpy('<f8', [], scalar),
  });
  const parsed = await parseNpz(zip);
  check(parsed.text_emb.shape.join('x') === '2x3', 'shape đúng');
  check(Array.from(parsed.text_emb.data).join(',') === '1,2,3,4,5,6', 'dữ liệu f32 đúng');
  check(parsed.eps.shape.length === 0 && Math.abs(parsed.eps.data[0] - 0.5) < 1e-9, 'mảng vô hướng f64');
}

/* ───────────── Engine với model giả ───────────── */

async function testEngineFlow() {
  console.log('  • engine: luồng sinh với model giả');
  const H = 4;
  const nVq = 2;
  const Va = 5;
  const Vt = 10;
  const EOS = 9;
  const SGS = 8;
  const PAD = 4;
  const config: VieNeuConfig = {
    n_vq: nVq,
    hidden_size: H,
    num_hidden_layers: 1,
    local_num_hidden_layers: 1,
    local_num_attention_heads: 1,
    audio_pad_token_id: PAD,
    text_prompt_start_token_id: 6,
    text_prompt_end_token_id: 7,
    speech_generation_start_token_id: SGS,
    speech_generation_end_token_id: EOS,
    audio_ref_slot_token_id: 5,
    default_style_token_id: 3,
  };

  const textEmb = new Float32Array(Vt * H);
  textEmb[EOS * H] = 1; // head văn bản: argmax = EOS khi slot0 = (1,0,0,0)
  const audioEmb = new Float32Array(nVq * Va * H).map((_, i) => (i % 7) * 0.01);
  const heads: VieNeuHeads = {
    text_emb: { shape: [Vt, H], data: textEmb },
    audio_emb: { shape: [nVq, Va, H], data: audioEmb },
    xvec_w: f32(new Array(H * 3).fill(0.1), [H, 3]),
    xvec_b: f32([0, 0, 0, 0], [H]),
    xvec_ln_w: f32([1, 1, 1, 1], [H]),
    xvec_ln_b: f32([0, 0, 0, 0], [H]),
    xvec_ln_eps: f32([1e-5], []),
  };

  const voiceCodes = [
    [1, 2],
    [3, 4],
    [0, 1],
  ];
  const catalog: VoiceCatalog = {
    default_voice: 'Test',
    presets: {
      Test: {
        description: 'thử',
        gender: 'female',
        region: 'Bắc',
        style: 'tu_nhien',
        speaker_emb: [0.2, 0.1, -0.3],
        codes: voiceCodes,
      },
    },
  };

  const calls: Record<string, Array<Record<string, Tensor>>> = { prefill: [], decode: [], acoustic: [], codec: [] };
  let firstAcousticCalls = 0;
  const ref = voiceCodes.length;

  const prefill: ModelRunner = {
    async run(feeds) {
      calls.prefill.push(feeds);
      const T = feeds.inputs_embeds.dims[1];
      return [
        { type: 'float32', data: new Float32Array(T * H), dims: [1, T, H] },
        { type: 'float32', data: new Float32Array(0), dims: [1, 1, 0, H] },
        { type: 'float32', data: new Float32Array(0), dims: [1, 1, 0, H] },
      ];
    },
  };

  const decode: ModelRunner = {
    async run(feeds) {
      calls.decode.push(feeds);
      return [
        { type: 'float32', data: new Float32Array(H), dims: [1, 1, H] },
        feeds.past_k_0,
        feeds.past_v_0,
      ];
    },
  };

  const acoustic: ModelRunner = {
    async run(feeds) {
      calls.acoustic.push(feeds);
      const tokens = feeds.token_emb.dims[1];
      const hidden = new Float32Array(tokens * H);
      if (tokens === 2) {
        firstAcousticCalls++;
        // Frame thứ 3 (chỉ số 2) đạt EOS.
        if (firstAcousticCalls >= 3) hidden[0] = 1;
      }
      const pk = { type: 'float32' as const, data: new Float32Array(0), dims: [1, 1, 0, H] };
      return [{ type: 'float32', data: hidden, dims: [1, tokens, H] }, pk, pk];
    },
  };

  const codec: ModelRunner = {
    async run(feeds) {
      calls.codec.push(feeds);
      const T = feeds.audio_codes.dims[1];
      const S = T * 4;
      return [{ type: 'float32', data: new Float32Array(S).fill(0.25), dims: [1, 1, S] }];
    },
  };

  const g2p: G2PBackend = {
    phonemize: (text) => text,
    puncNorm: (t) => t,
  };

  const engine = new VieNeuEngine({
    config,
    heads,
    encodePhonemes: (p) => Array.from(p).map((_, i) => i % 3), // 2 ký tự -> 2 id
    models: { prefill, decodeStep: decode, acoustic, codecDecode: codec },
    g2p,
    catalog,
  });

  const result = await engine.synthesize('ab', 'Test', { rand: () => 0.5, frameCap: true });
  check(calls.prefill.length === 1, 'prefill chạy đúng một lần');
  // [style, <tps>, phoneme x2, <tpe>] = 5 hàng văn bản, cộng 3 khung tham chiếu.
  check(calls.prefill[0].inputs_embeds.dims[1] === 5 + ref, `độ dài prompt = 5 + ${ref} ref, có ${calls.prefill[0].inputs_embeds.dims[1]}`);
  check(calls.prefill[0].inputs_embeds.dims[2] === H, 'prompt có H chiều');

  check(calls.acoustic.length === 3 * nVq, `số lần gọi acoustic: ${calls.acoustic.length}`);
  check(calls.decode.length === 2, `frame cuối không gọi decode step: ${calls.decode.length}`);
  const T = calls.prefill[0].inputs_embeds.dims[1];
  calls.decode.forEach((feeds, i) => {
    check(feeds.position_ids.data[0] === BigInt(T + i), `position_ids của decode step ${i} = T + ${i}`);
  });
  check(calls.codec.length === 1 && calls.codec[0].audio_codes.dims.join(',') === `1,3,${nVq}`, 'codec nhận 3 frame');
  check(result.samples.length === 12 && result.sampleRate === 48000, `đầu ra 12 mẫu: ${result.samples.length}`);
  check(result.voiceId === 'Test' && result.chunks === 1, 'metadata kết quả');

  const empty = await engine.synthesize('   ', 'Test', { rand: () => 0.5 });
  check(empty.samples.length === 0, 'văn bản trống không gọi model');
}

export async function runVieneuTests() {
  console.log('\n--- VieNeu trên trình duyệt (web) ---');
  testVoices();
  testParity();
  testEmotionFlow();
  testWasmBinding();
  testWav();
  testSampling();
  testChunking();
  await testNpz();
  await testEngineFlow();
}
