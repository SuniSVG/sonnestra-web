/**
 * Logic thuần để gọi Space Qwen3.5-Omni an toàn với schema thật của Space.
 * Tên tham số và endpoint được đọc từ view_api() lúc chạy, không đoán cứng.
 */

export interface SpaceParam {
  parameter_name: string;
  label?: string;
  parameter_has_default?: boolean;
  example_input?: unknown;
}

export type AttachmentKind = 'image' | 'audio' | 'video';

export interface SpaceInput {
  message: string;
  history: [string, string][];
  system: string;
  temperature: number;
  top_p: number;
  top_k: number;
  attachment?: { kind: AttachmentKind; file: unknown } | null;
}

/** Chọn endpoint chat: ưu tiên /chat_predict, sau đó tên có chữ "chat". */
export function pickEndpoint(names: string[]): string | null {
  if (names.includes('/chat_predict')) return '/chat_predict';
  return names.find((n) => /chat/i.test(n)) ?? null;
}

/** Space có thể nhận lịch sử dạng cặp [người, Artes] hoặc dạng {role, content}. Đoán theo ví dụ của Space. */
function historyFor(example: unknown, history: [string, string][]): unknown {
  // Chỉ dùng dạng cặp khi ví dụ của Space là cặp. Mọi trường hợp khác dùng role/content (dạng mặc định của Space).
  const usesPairs = Array.isArray(example) && example.length > 0 && Array.isArray(example[0]);
  if (usesPairs) return history;
  return history.flatMap(([u, a]) => [
    { role: 'user', content: u },
    { role: 'assistant', content: a },
  ]);
}

/** Ghép giá trị cho từng tham số của endpoint dựa trên tên và nhãn. */
export function buildPayload(params: SpaceParam[], input: SpaceInput): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const p of params) {
    const key = `${p.parameter_name} ${p.label ?? ''}`.toLowerCase();
    let value: unknown;
    if (/image|audio|video/.test(key)) {
      const kind = (['image', 'audio', 'video'] as const).find((k) => key.includes(k));
      value = kind && input.attachment?.kind === kind ? input.attachment.file : null;
    } else if (/system/.test(key)) {
      value = input.system;
    } else if (/temp/.test(key)) {
      value = input.temperature;
    } else if (/top[ _]?p\b|top_p|topp/.test(key)) {
      value = input.top_p;
    } else if (/top[ _]?k\b|top_k|topk/.test(key)) {
      value = input.top_k;
    } else if (/hist|conversation|chat/.test(key)) {
      value = historyFor(p.example_input, input.history);
    } else if (/text|message|prompt|query|input/.test(key)) {
      value = input.message;
    } else if (p.parameter_has_default) {
      continue; // để Space tự dùng mặc định
    } else {
      value = p.example_input ?? null;
    }
    out[p.parameter_name] = value;
  }
  return out;
}

/** Lấy phần trả lời của Artes từ kết quả. Hỗ trợ chuỗi, danh sách cặp và danh sách {role, content}. */
export function extractAnswer(data: unknown): string | null {
  if (typeof data === 'string') return data.trim() || null;
  if (!Array.isArray(data)) return null;

  for (const item of data) {
    if (typeof item === 'string' && item.trim()) return item.trim();
  }

  let last: unknown = data[data.length - 1];
  // Danh sách cặp có thể nằm trong một phần tử: [[[u, a], [u, a]]]
  if (Array.isArray(last) && Array.isArray(last[0]) && last.length > 0) last = last[last.length - 1];
  if (Array.isArray(last) && typeof last[1] === 'string' && last[1].trim()) return last[1].trim();
  if (last && typeof last === 'object' && typeof (last as { content?: unknown }).content === 'string') {
    const content = (last as { content: string }).content.trim();
    return content || null;
  }
  return null;
}

/** Giới hạn thời gian chờ Space. Netlify cắt function quá lâu và trả 502, nên phải tự trả lỗi trước đó. */
export const SPACE_BUDGET_MS = 22_000;

export type SpaceErrorKind = 'timeout' | 'warming' | 'other';

/** Phân loại lỗi để chọn thông điệp phù hợp cho người dùng. */
export function classifySpaceError(message: string): SpaceErrorKind {
  if (/timeout|timed out|hết thời gian/i.test(message)) return 'timeout';
  if (/50[234]|starting|sleeping|building|unavailable|queue|khởi động/i.test(message)) return 'warming';
  return 'other';
}

/** Chạy promise với hạn thời gian. Hết hạn thì ném lỗi "timeout". */
export function withBudget<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout: Space trả lời quá lâu')), ms);
  });
  return Promise.race([promise, limit]).finally(() => {
    if (timer) clearTimeout(timer);
  }) as Promise<T>;
}
