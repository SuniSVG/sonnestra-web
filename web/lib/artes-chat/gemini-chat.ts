import { ArtesError } from './errors';

/**
 * Chuỗi model Gemini cho chat Artes, theo thứ tự ưu tiên. Thiếu thì dùng mặc định này.
 * Đổi bằng ARTES_GEMINI_MODELS (danh sách cách nhau bằng dấu phẩy), không cần sửa code.
 * Model nào Google trả 404 (không tồn tại hoặc chưa bật) sẽ được bỏ qua và chuyển sang model sau.
 */
export const DEFAULT_GEMINI_CHAT_CHAIN: readonly string[] = [
  'gemini-4-heli',
  'gemini-4-hydro',
  'gemini-3.5-flash-lite',
  'gemma-3-27b-it',
];

/** Tách chuỗi cấu hình thành danh sách model. Chỉ giữ ký tự an toàn, bỏ trùng; rỗng thì dùng mặc định. */
export function parseChain(raw: string | undefined | null): string[] {
  const list = String(raw ?? '')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s) => /^[A-Za-z0-9._-]+$/.test(s));
  const uniq = [...new Set(list)];
  return uniq.length ? uniq : [...DEFAULT_GEMINI_CHAT_CHAIN];
}

export interface HistoryPair {
  user: string;
  assistant: string;
}

export interface GeminiKey {
  label: string;
  apiKey: string;
}

/** Nguồn khóa và nơi ghi nhận kết quả. VPS dùng kho provider_keys; web dùng GEMINI_API_KEY. */
export interface GeminiKeyPool {
  keys(): Promise<GeminiKey[]>;
  /** Khóa bị từ chối (sai hoặc bị thu hồi): ghi lại để nghỉ dài. */
  authFailed?(label: string, message: string): Promise<void>;
  /** Khóa vừa dùng thành công. */
  used?(label: string): Promise<void>;
}

export interface GeminiChatInput {
  message: string;
  history: HistoryPair[];
  system?: string;
}

export interface GeminiChatDeps {
  chain: readonly string[];
  pool: GeminiKeyPool;
  /** Ngân sách tổng cho một lượt, gồm cả các lần thử và chuyển model. */
  timeoutMs: number;
  fetchImpl?: typeof fetch;
  /** Độ trễ trước mỗi lần thử lại khi lỗi tạm thời (5xx). Test có thể đặt [0, 0]. */
  retryDelaysMs?: number[];
  now?: () => number;
  log?: (msg: string) => void;
}

export interface GeminiChatResult {
  text: string;
  model: string;
  keyLabel: string;
}

const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const ATTEMPT_MS = 90_000;
/**
 * Thời gian tối đa để một model trả lời trước khi chuyển sang model kế tiếp.
 * Quá 30 giây không có kết quả thì bỏ model đó, không đổi khóa để chờ tiếp.
 */
export const MODEL_FALLBACK_MS = 30_000;
const MAX_OUTPUT_TOKENS = 2048;
const TRANSIENT_STATUS = new Set([500, 502, 503, 504]);
const DEFAULT_RETRY_MS = [2000, 5000];
const KEY_INVALID_RE = /API key not valid|API_KEY_INVALID/i;
const QUOTA_RE = /RESOURCE_EXHAUSTED|quota|rate limit/i;

class AttemptError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'AttemptError';
    this.status = status;
  }
}

/** Gemma qua Gemini API không nhận system instruction, nên phải ghép vào tin nhắn. */
export function isGemma(model: string): boolean {
  return /^gemma/i.test(model);
}

/** Dựng nội dung nhiều lượt. Bỏ các cặp rỗng (Gemini từ chối phần nội dung rỗng). */
export function buildContents(input: GeminiChatInput, gemmaMode: boolean) {
  const turns: Array<{ role: 'user' | 'model'; text: string }> = [];
  for (const h of input.history) {
    const u = h.user.trim();
    const a = h.assistant.trim();
    if (!u || !a) continue;
    turns.push({ role: 'user', text: u }, { role: 'model', text: a });
  }
  turns.push({ role: 'user', text: input.message.trim() });
  if (gemmaMode && input.system) {
    turns[0] = { ...turns[0], text: `${input.system}\n\n${turns[0].text}` };
  }
  return turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] }));
}

function redact(text: string, apiKey: string): string {
  return apiKey ? text.split(apiKey).join('[khóa]') : text;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function callModelOnce(
  model: string,
  key: GeminiKey,
  input: GeminiChatInput,
  deps: GeminiChatDeps,
): Promise<{ text: string; model: string }> {
  const f = deps.fetchImpl ?? fetch;
  const gemma = isGemma(model);
  const body: Record<string, unknown> = {
    contents: buildContents(input, gemma),
    generationConfig: { temperature: 0.7, maxOutputTokens: MAX_OUTPUT_TOKENS },
  };
  if (!gemma && input.system) body.systemInstruction = { parts: [{ text: input.system }] };

  const ac = new AbortController();
  const timer = setTimeout(
    () => ac.abort(new Error('Hết thời gian chờ Gemini')),
    Math.max(1000, Math.min(ATTEMPT_MS, deps.timeoutMs)),
  );
  try {
    const res = await f(`${API}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key.apiKey },
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    let json: any = null;
    try { json = await res.json(); } catch { /* không phải JSON */ }
    if (!res.ok) {
      const msg = redact(String(json?.error?.message || `HTTP ${res.status}`), key.apiKey);
      throw new AttemptError(`Gemini ${res.status}: ${msg.slice(0, 200)}`, res.status);
    }
    const parts: Array<{ text?: string }> = json?.candidates?.[0]?.content?.parts ?? [];
    const text = parts.map((p) => (typeof p.text === 'string' ? p.text : '')).join('').trim();
    if (!text) throw new AttemptError('Gemini trả về nội dung rỗng.');
    return { text, model: json?.modelVersion || model };
  } catch (err) {
    if (err instanceof AttemptError) throw err;
    // Lỗi mạng hoặc hết thời gian chờ: không có mã HTTP.
    const msg = redact(err instanceof Error ? err.message : String(err), key.apiKey);
    throw new AttemptError(msg.slice(0, 200));
  } finally {
    clearTimeout(timer);
  }
}

/** Thử lại có backoff khi lỗi 5xx tạm thời. Lỗi khác ném ngay. */
async function callModel(
  model: string,
  key: GeminiKey,
  input: GeminiChatInput,
  deps: GeminiChatDeps,
): Promise<{ text: string; model: string }> {
  const delays = deps.retryDelaysMs ?? DEFAULT_RETRY_MS;
  for (let attempt = 0; ; attempt++) {
    try {
      return await callModelOnce(model, key, input, deps);
    } catch (err) {
      const transient = err instanceof AttemptError && err.status !== undefined && TRANSIENT_STATUS.has(err.status);
      if (!transient || attempt >= delays.length) throw err;
      await sleep(delays[attempt]);
    }
  }
}

/**
 * Trả lời một lượt bằng chuỗi model.
 *  - Trong cùng một model: hết quota (429) hoặc khóa bị từ chối thì đổi sang khóa khác.
 *    Quota tính theo từng model, nên không đánh dấu khóa là hỏng cho các model khác.
 *  - Khóa bị từ chối (401, hoặc "API key not valid"): ghi nhận vào kho để nghỉ, bỏ qua trong lượt này.
 *  - Model không tồn tại (404), hoặc hết khóa cho model này: chuyển sang model kế tiếp.
 *  - Hết cả chuỗi: ném upstream_unavailable. Không bao giờ ghi khóa hay nội dung vào lỗi.
 */
export async function askGeminiChain(input: GeminiChatInput, deps: GeminiChatDeps): Promise<GeminiChatResult> {
  const keys = (await deps.pool.keys()).filter((k) => k.apiKey);
  if (!keys.length) {
    throw new ArtesError('not_configured', 'Không có khóa Gemini khả dụng.', 500);
  }
  const now = deps.now ?? Date.now;
  const deadline = now() + deps.timeoutMs;
  const log = deps.log ?? (() => {});
  const invalid = new Set<string>();
  const failures: string[] = [];

  for (const model of deps.chain) {
    if (now() >= deadline) throw new ArtesError('upstream_timeout', 'Artes trả lời quá lâu.', 504);
    // Mỗi model có ngân sách riêng (MODEL_FALLBACK_MS), không vượt quá ngân sách chung.
    const modelDeadline = Math.min(deadline, now() + MODEL_FALLBACK_MS);
    for (const key of keys) {
      if (invalid.has(key.label)) continue;
      const remaining = modelDeadline - now();
      if (remaining <= 0) {
        failures.push(`${model}:chậm`);
        log(`[artes/gemini] ${model} quá ${MODEL_FALLBACK_MS / 1000}s, chuyển model`);
        break;
      }
      try {
        const out = await callModel(model, key, input, { ...deps, timeoutMs: remaining });
        await deps.pool.used?.(key.label).catch(() => {});
        log(`[artes/gemini] trả lời bằng ${out.model}`);
        return { text: out.text, model: out.model, keyLabel: key.label };
      } catch (err) {
        const status = err instanceof AttemptError ? err.status : undefined;
        const msg = err instanceof Error ? err.message : String(err);
        failures.push(`${model}:${status ?? 'net'}`);

        if (status === 404) {
          log(`[artes/gemini] ${model} không dùng được (404), chuyển model`);
          break;
        }
        if (status === 401 || status === 403 || KEY_INVALID_RE.test(msg)) {
          invalid.add(key.label);
          log(`[artes/gemini] khóa ${key.label} bị từ chối (${status ?? 'khóa sai'}), bỏ qua`);
          if (status === 401 || KEY_INVALID_RE.test(msg)) {
            await deps.pool.authFailed?.(key.label, msg).catch(() => {});
          }
          continue;
        }
        if (status === 429 || QUOTA_RE.test(msg)) {
          log(`[artes/gemini] ${model} hết quota trên khóa ${key.label}, thử khóa khác`);
          continue;
        }
        log(`[artes/gemini] ${model} lỗi (${status ?? 'mạng'}), chuyển model`);
        break;
      }
    }
  }

  throw new ArtesError(
    'upstream_unavailable',
    `Tất cả model Gemini trong chuỗi đều lỗi: ${failures.slice(-10).join(', ')}`,
    503,
  );
}

/** Đọc khóa từ biến môi trường (web): một hoặc nhiều khóa, cách nhau bằng dấu phẩy hoặc xuống dòng. */
export function geminiKeysFromEnv(raw: string | undefined | null): GeminiKey[] {
  const list = [...new Set(String(raw ?? '').split(/[\s,]+/).map((s) => s.trim()).filter(Boolean))];
  return list.map((apiKey, i) => ({ label: `env-${i + 1}`, apiKey }));
}
