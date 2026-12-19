import { Client } from '@gradio/client';
import { ARTES_CHAT } from '@/config/artes-chat';
import { ArtesError } from './errors';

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
      return input.message;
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
async function openSession(): Promise<GradioClientLike> {
  if (!ARTES_CHAT.gradioUrl) throw new ArtesError('not_configured', 'Thiếu ARTES_GRADIO_URL', 500);
  const auth = parseAuth(ARTES_CHAT.auth);
  try {
    return (await Client.connect(ARTES_CHAT.gradioUrl, (auth ? { auth } : {}) as never)) as unknown as GradioClientLike;
  } catch (err) {
    throw new ArtesError('upstream_unavailable', `Không kết nối được Gradio: ${(err as Error).message}`, 503);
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
 * Gửi một lượt hỏi và chờ câu trả lời đầy đủ.
 * Gradio không gửi từng chữ ở chế độ này, nên trả về cả khối; client tự
 * hiệu ứng gõ dần.
 */
export async function askArtes(input: { message: string; history: HistoryPair[]; system?: string }): Promise<string> {
  const client = await openSession();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const schema = await getSchema(client);
    const data = buildPayload(schema.params, input);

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
