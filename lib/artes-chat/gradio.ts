import { Client } from '@gradio/client';
import { ARTES_CHAT } from '@/config/artes-chat';
import { ArtesError } from './errors';
import { ARTES_SYSTEM_PROMPT } from './persona-server';
import { connectErrorCode, otherHistoryFormat, shouldRetryOtherFormat } from './diagnose';
import type { GradioDiagnosis, GradioStage } from './types-stage';

export type { GradioDiagnosis, GradioStage } from './types-stage';

/**
 * Adapter gọi Space/Gradio chatbot. CHỈ chạy trên server (route handler).
 *
 * Không đoán tên endpoint hay tham số: đọc view_api() của Gradio lúc chạy,
 * chọn endpoint (ARTES_GRADIO_API_NAME, rồi "/chat", rồi tên có chữ "chat"),
 * và ghép tham số theo tên. Nếu không khớp thì ném upstream_schema kèm tên
 * tham số thật để dễ sửa cấu hình.
 */

export interface HistoryPair {
  user: string;
  assistant: string;
}

interface GradioParam {
  parameter_name?: string;
  label?: string;
  parameter_has_default?: boolean;
  parameter_default?: unknown;
  /** Kiểu Python, ví dụ "dict(text: str, files: list[filepath])" cho ô nhập đa phương tiện. */
  python_type?: { type?: string };
  component?: string;
}

/** Ô nhập đa phương tiện (Multimodal Textbox) nhận dict {text, files}, không nhận chuỗi thô. */
export function isMultimodalParam(p: GradioParam): boolean {
  const t = `${p.python_type?.type ?? ''} ${p.component ?? ''}`;
  return /^dict|multimodal/i.test(t.trim());
}

interface GradioApiInfo {
  named_endpoints?: Record<string, { parameters?: GradioParam[] }>;
}

interface GradioClientLike {
  view_api(): Promise<GradioApiInfo>;
  predict(endpoint: string, data: unknown[]): Promise<{ data?: unknown[] }>;
}

interface Schema {
  endpoint: string;
  params: GradioParam[];
  at: number;
}

/**
 * Chỉ cache SCHEMA (tên endpoint, danh sách tham số), không cache session.
 * Lý do: Gradio (ChatInterface) giữ lịch sử theo session phía server. Nếu dùng
 * chung một Client cho mọi người dùng, hội thoại của người này sẽ lọt sang
 * người khác. Mỗi lượt hỏi vì vậy mở một session mới; toàn bộ ngữ cảnh đi qua
 * lịch sử trong DB của Artes.
 */
const SCHEMA_TTL_MS = 5 * 60 * 1000;
let schemaCache: Schema | null = null;

/** Chọn endpoint chat từ danh sách tên. */
export function pickEndpoint(names: string[], preferred: string): string | null {
  if (preferred) {
    const want = preferred.startsWith('/') ? preferred : `/${preferred}`;
    return names.includes(want) ? want : null;
  }
  return names.find((n) => n === '/chat') ?? names.find((n) => /chat/i.test(n)) ?? names[0] ?? null;
}

const MESSAGE_KEY = /message|prompt|input|query|^text$|user/i;
const HISTORY_KEY = /history|conversation|context/i;
/** Tham số system: phải kiểm tra TRƯỚC MESSAGE_KEY, vì "system_prompt" cũng khớp "prompt". */
const SYSTEM_KEY = /system/i;

/**
 * Ghép mảng tham số theo đúng thứ tự Gradio yêu cầu.
 * Tham số không khớp và không có giá trị mặc định thì ném lỗi rõ ràng.
 */
export function buildPayload(
  params: GradioParam[],
  input: { message: string; history: HistoryPair[]; system?: string },
  historyFormat: 'pairs' | 'messages' = ARTES_CHAT.historyFormat,
): unknown[] {
  let messageUsed = false;
  return params.map((p) => {
    const key = `${p.parameter_name ?? ''} ${p.label ?? ''}`;
    if (SYSTEM_KEY.test(key) && !HISTORY_KEY.test(key)) {
      // Không bao giờ đưa tin của người dùng vào tham số system.
      if (input.system) return input.system;
      if (p.parameter_has_default) return p.parameter_default ?? null;
      throw new ArtesError(
        'upstream_schema',
        `Tham số Gradio không khớp: "${p.parameter_name ?? p.label ?? '?'}"`,
        502,
      );
    }
    if (!HISTORY_KEY.test(key) && MESSAGE_KEY.test(key) && !messageUsed) {
      messageUsed = true;
      return isMultimodalParam(p) ? { text: input.message, files: [] } : input.message;
    }
    if (HISTORY_KEY.test(key)) {
      return historyFormat === 'messages'
        ? input.history.flatMap((h) => [
            { role: 'user', content: h.user },
            { role: 'assistant', content: h.assistant },
          ])
        : input.history.map((h) => [h.user, h.assistant]);
    }
    if (p.parameter_has_default) return p.parameter_default ?? null;
    throw new ArtesError(
      'upstream_schema',
      `Tham số Gradio không khớp: "${p.parameter_name ?? p.label ?? '?'}"`,
      502,
    );
  });
}

/**
 * Đọc câu trả lời từ data[0]. Hỗ trợ chuỗi, danh sách cặp [user, bot]
 * (lấy cặp cuối), danh sách {role, content} (lấy assistant cuối), và
 * object {content}.
 */
export function extractReply(data: unknown[] | undefined): string {
  const first = data?.[0];
  if (typeof first === 'string') return first;
  if (first == null) return '';
  if (Array.isArray(first)) {
    const last = first[first.length - 1];
    if (Array.isArray(last)) {
      const bot = last[1];
      return typeof bot === 'string' ? bot : asText(bot);
    }
    if (last && typeof last === 'object' && 'role' in last) {
      const msgs = first.filter((m: any) => m?.role === 'assistant');
      return asText(msgs[msgs.length - 1]?.content ?? '');
    }
    return asText(last);
  }
  if (typeof first === 'object' && 'content' in (first as object)) {
    return asText((first as { content: unknown }).content);
  }
  // Space trả Json component (ví dụ {text: ...} hoặc {response: ...})
  if (typeof first === 'object' && !Array.isArray(first)) {
    const o = first as Record<string, unknown>;
    if ('text' in o) return asText(o.text);
    if ('response' in o) return asText(o.response);
  }
  throw new ArtesError('upstream_schema', 'Không đọc được câu trả lời từ Gradio.', 502);
}

function asText(v: unknown): string {
  if (typeof v === 'string') return v;
  if (v == null) return '';
  if (typeof v === 'object' && 'text' in (v as object)) return String((v as { text: unknown }).text ?? '');
  return String(v);
}

/* ---------- Kết nối ---------- */

function parseAuth(raw: string): [string, string] | undefined {
  const i = raw.indexOf(':');
  return i > 0 ? [raw.slice(0, i), raw.slice(i + 1)] : undefined;
}

/** Mở session mới (mỗi lượt một session, không dùng chung). */
async function openSession(token?: string): Promise<GradioClientLike> {
  if (!ARTES_CHAT.gradioUrl) throw new ArtesError('not_configured', 'Thiếu ARTES_GRADIO_URL', 500);
  const auth = parseAuth(ARTES_CHAT.auth);
  // Token lấy từ kho HF chung (worker/hf-pool). @gradio/client >= 2 gọi là `token`.
  const opts: Record<string, unknown> = {};
  if (auth) opts.auth = auth;
  if (token) opts.token = token;
  try {
    const connecting = Client.connect(ARTES_CHAT.gradioUrl, opts as never);
    return (await withTimeout(connecting, CONNECT_TIMEOUT_MS, 'kết nối')) as unknown as GradioClientLike;
  } catch (err) {
    // Ghi rõ URL đang dùng để admin đối chiếu với ARTES_GRADIO_URL trên VPS. Không ghi token.
    const msg = (err as Error).message || '';
    const code = connectErrorCode(msg);
    throw new ArtesError(
      code,
      `Không kết nối được Gradio (${ARTES_CHAT.gradioUrl}): ${msg}`,
      code === 'not_configured' ? 500 : 503,
    );
  }
}

async function getSchema(client: GradioClientLike): Promise<Schema> {
  if (schemaCache && Date.now() - schemaCache.at < SCHEMA_TTL_MS) return schemaCache;
  const info = await client.view_api();
  const names = Object.keys(info.named_endpoints ?? {});
  const endpoint = pickEndpoint(names, ARTES_CHAT.apiName);
  if (!endpoint) {
    throw new ArtesError(
      'upstream_schema',
      `Không tìm thấy endpoint chat. Endpoint hiện có: ${names.join(', ') || '(trống)'}`,
      502,
    );
  }
  schemaCache = { endpoint, params: info.named_endpoints?.[endpoint]?.parameters ?? [], at: Date.now() };
  return schemaCache;
}

/**
 * Space không có tham số lịch sử đặt tên (ChatInterface giữ lịch sử phía server
 * theo session, mà mỗi lượt Artes mở session mới). Khi đó nhúng lịch sử vào nội
 * dung câu hỏi để model vẫn có ngữ cảnh. Lịch sử đã được giới hạn độ dài ở repo.
 */
export function withEmbeddedHistory(
  input: { message: string; history: HistoryPair[]; system?: string },
  params: GradioParam[],
): { message: string; history: HistoryPair[]; system?: string } {
  const hasHistoryParam = params.some((p) => HISTORY_KEY.test(`${p.parameter_name ?? ''} ${p.label ?? ''}`));
  if (hasHistoryParam || input.history.length === 0) return input;
  const transcript = input.history.map((h) => `Người dùng: ${h.user}\nArtes: ${h.assistant}`).join('\n\n');
  return {
    ...input,
    message: `Lịch sử trò chuyện trước đó:\n${transcript}\n\nCâu hỏi hiện tại: ${input.message}`,
  };
}

const CONNECT_RETRY_DELAY_MS = 3000;
const STEP_TIMEOUT_MS = 15_000;
/** Space đang ngủ có thể mất một lúc để thức dậy, nhưng không được treo vô hạn. */
const CONNECT_TIMEOUT_MS = 60_000;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const guard = new Promise<never>((_, reject) => {
    t = setTimeout(() => reject(new Error(`Quá ${ms / 1000}s ở bước ${label}`)), ms);
  });
  return Promise.race([p, guard]).finally(() => clearTimeout(t));
}

async function askOnce(
  input: { message: string; history: HistoryPair[]; system?: string },
  format: 'pairs' | 'messages',
  token?: string,
): Promise<string> {
  const client = await openSession(token);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const schema = await getSchema(client);
    const data = buildPayload(schema.params, withEmbeddedHistory(input, schema.params), format);

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new ArtesError('upstream_timeout', 'Quá thời gian chờ Gradio', 504)),
        ARTES_CHAT.timeoutMs,
      );
    });
    const result = await Promise.race([client.predict(schema.endpoint, data), timeout]);
    return extractReply(result.data);
  } catch (err) {
    schemaCache = null; // lần sau đọc lại schema, phòng khi Space đổi API
    if (err instanceof ArtesError) throw err;
    const msg = (err as Error).message || '';
    const code = /busy|queue|unavailable|503|502|504|connection|ECONN/i.test(msg) ? 'upstream_unavailable' : 'upstream_error';
    throw new ArtesError(code, msg || 'Lỗi Gradio', 502);
  } finally {
    clearTimeout(timer);
  }
}

/** Thử lại một lần khi Space đang khởi động, bận hoặc kết nối chập chờn. */
async function askWithRetry(
  input: { message: string; history: HistoryPair[]; system?: string },
  format: 'pairs' | 'messages',
  token?: string,
): Promise<string> {
  try {
    return await askOnce(input, format, token);
  } catch (err) {
    if (err instanceof ArtesError && err.code === 'upstream_unavailable') {
      await sleep(CONNECT_RETRY_DELAY_MS);
      return askOnce(input, format, token);
    }
    throw err;
  }
}

/**
 * Gửi một lượt hỏi và chờ câu trả lời đầy đủ.
 * Gradio không gửi từng chữ ở chế độ này, nên trả về cả khối; client tự
 * hiệu ứng gõ dần.
 *
 * Nếu Gradio từ chối định dạng lịch sử, thử định dạng còn lại một lần.
 */
export async function askArtes(
  input: { message: string; history: HistoryPair[]; system?: string },
  token?: string,
): Promise<string> {
  const primary = ARTES_CHAT.historyFormat;
  try {
    return await askWithRetry(input, primary, token);
  } catch (err) {
    if (err instanceof ArtesError && shouldRetryOtherFormat(err.code, err.message, input.history.length)) {
      return askWithRetry(input, otherHistoryFormat(primary), token);
    }
    throw err;
  }
}

/**
 * Chẩn đoán kết nối Gradio mà KHÔNG gọi model, nên không tốn lượt trả lời.
 * Dừng ở bước đầu tiên bị lỗi và cho biết bước đó để dễ sửa.
 */
export async function diagnoseGradio(): Promise<GradioDiagnosis> {
  const t0 = Date.now();
  let stage: GradioStage = 'connect';
  const fail = (message: string, extra: Partial<GradioDiagnosis> = {}): GradioDiagnosis => ({
    ok: false,
    stage,
    message,
    latencyMs: Date.now() - t0,
    ...extra,
  });

  try {
    const client = await withTimeout(openSession(), STEP_TIMEOUT_MS, 'kết nối');

    stage = 'view_api';
    const info = await withTimeout(client.view_api(), STEP_TIMEOUT_MS, 'đọc API');
    const names = Object.keys(info.named_endpoints ?? {});

    stage = 'endpoint';
    const endpoint = pickEndpoint(names, ARTES_CHAT.apiName);
    if (!endpoint) {
      return fail(`Không có endpoint chat. Endpoint hiện có: ${names.join(', ') || '(trống)'}`, { endpoints: names });
    }

    stage = 'params';
    const params = info.named_endpoints?.[endpoint]?.parameters ?? [];
    const paramNames = params.map((p) => p.parameter_name ?? p.label ?? '?');
    try {
      buildPayload(params, { message: 'ping', history: [], system: ARTES_SYSTEM_PROMPT });
    } catch (err) {
      return fail((err as Error).message, { endpoint, endpoints: names, params: paramNames });
    }

    stage = 'done';
    const hasHistory = params.some((p) => /history|conversation|context/i.test(`${p.parameter_name ?? ''} ${p.label ?? ''}`));
    const hasSystem = params.some(
      (p) => SYSTEM_KEY.test(`${p.parameter_name ?? ''} ${p.label ?? ''}`) && !HISTORY_KEY.test(`${p.parameter_name ?? ''} ${p.label ?? ''}`),
    );
    return {
      ok: true,
      historyMode: hasHistory ? 'param' : 'embedded',
      systemParam: hasSystem,
      stage,
      message: hasSystem
        ? 'Sẵn sàng nhận câu hỏi'
        : 'Sẵn sàng, nhưng Space không có tham số system nên persona Artes 1.0 không được áp dụng',
      endpoint,
      endpoints: names,
      params: paramNames,
      latencyMs: Date.now() - t0,
    };
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }
}
