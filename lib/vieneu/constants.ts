/**
 * Hằng số cho VieNeu chạy trên trình duyệt. Mọi giá trị bên dưới khớp với
 * vieneu/_v3_turbo_engine/onnx_runtime_lite.py (SDK vieneu 3.8.3).
 */

/** Codec MOSS chạy 48 kHz, 1 frame = 3840 mẫu (12.5 frame/giây). */
export const VIENEU_SAMPLE_RATE = 48000;
export const CODEC_SAMPLES_PER_FRAME = 3840;

/**
 * Thư mục ONNX của model. Mặc định lấy trực tiếp từ Hugging Face, có thể đổi
 * bằng biến NEXT_PUBLIC_VIENEU_MODEL_BASE (ví dụ bucket riêng của bạn).
 * Biến NEXT_PUBLIC_* được nhúng lúc build, nên phải build lại khi đổi.
 */
export const MODEL_BASE_URL: string =
  process.env.NEXT_PUBLIC_VIENEU_MODEL_BASE ||
  'https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo/resolve/main/onnx_update';

/** Thư mục codec MOSS (bản ONNX). */
export const CODEC_BASE_URL: string =
  process.env.NEXT_PUBLIC_VIENEU_CODEC_BASE ||
  'https://huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX/resolve/main';

/** Gói ONNX Runtime Web chạy WASM, ghim đúng phiên bản trong package.json. */
export const ORT_WASM_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';

/** Bộ phonemizer sea-g2p (WASM + từ điển), do scripts build_wasm.sh tạo ra. */
/** Thư mục chứa sea_g2p.wasm và sea_g2p.bin.gz. Mặc định là public/vieneu (chạy local),
 *  đặt NEXT_PUBLIC_VIENEU_G2P_BASE để trỏ tới Supabase Storage khi deploy. */
const G2P_BASE: string = process.env.NEXT_PUBLIC_VIENEU_G2P_BASE || '/vieneu';
export const G2P_WASM_URL = `${G2P_BASE}/sea_g2p.wasm`;
export const G2P_DICT_URL = `${G2P_BASE}/sea_g2p.bin.gz`;
export const VOICES_URL = '/vieneu/voices.json';

export const GRAPH_FILES = {
  prefill: 'vieneu_prefill.onnx',
  decodeStep: 'vieneu_decode_step.onnx',
  acoustic: 'vieneu_acoustic_cached.onnx',
  backboneData: 'vieneu_backbone_shared.data',
  heads: 'vieneu_v3_heads.npz',
  config: 'config.json',
  tokenizer: 'tokenizer.json',
} as const;

export const CODEC_FILES = {
  decodeFull: 'moss_audio_tokenizer_decode_full.onnx',
  decodeData: 'moss_audio_tokenizer_decode_shared.data',
} as const;

/** Tham số lấy mẫu mặc định của engine Python (infer). */
export const DEFAULT_SAMPLING = {
  temperature: 0.8,
  topK: 25,
  topP: 0.95,
  repetitionPenalty: 1.2,
  repetitionWindow: 64,
  maxNewFrames: 300,
} as const;

/** Khoảng lặng giữa các đoạn, theo V3_GAP_SILENCE trong core_utils.py. */
export const GAP_SILENCE_SECONDS = { paragraph: 0.7, sentence: 0.5 } as const;

/** Giới hạn độ dài văn bản cho một lần tạo giọng trên trình duyệt. */
export const MAX_TEXT_CHARS = 1000;
