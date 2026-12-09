import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';

/**
 * Chat với mô hình MiniCPM qua API tương thích OpenAI của ModelBest.
 * Khóa API chỉ nằm trên máy chủ (MODELBEST_API_KEY), không bao giờ gửi về trình duyệt.
 * Route này yêu cầu đăng nhập vì mỗi lượt gọi tốn chi phí của nhà cung cấp.
 */

const BASE_URL = (process.env.MODELBEST_BASE_URL || 'https://api.modelbest.cn/v1').replace(/\/+$/, '');
const API_KEY = process.env.MODELBEST_API_KEY || '';
const MODELS = (process.env.MODELBEST_MODELS || 'MiniCPM5-15B-A2.5B,MiniCPM-V-4.6-Instruct')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
const DEFAULT_MODEL = MODELS[0];
const MAX_TOKENS = Number(process.env.MODELBEST_MAX_TOKENS) || 16384;
const TIMEOUT_MS = Number(process.env.MODELBEST_TIMEOUT_MS) || 600_000;

const MAX_MESSAGE_CHARS = 8_000;
const MAX_HISTORY_TURNS = 20;

type HistoryTurn = [string, string];

interface ChatBody {
  message: string;
  history: HistoryTurn[];
  thinking: boolean;
  temperature: number;
  top_p: number;
  model: string;
}

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Chỉ cho phép đúng những model đã cấu hình. */
export async function GET(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  return NextResponse.json(
    { models: MODELS, default_model: DEFAULT_MODEL, configured: Boolean(API_KEY) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

function parseBody(raw: unknown): ChatBody | string {
  if (!raw || typeof raw !== 'object') return 'Dữ liệu không hợp lệ.';
  const b = raw as Record<string, unknown>;

  if (typeof b.message !== 'string' || !b.message.trim()) return 'Tin nhắn không được để trống.';
  if (b.message.length > MAX_MESSAGE_CHARS) return `Tin nhắn vượt quá ${MAX_MESSAGE_CHARS} ký tự.`;

  const history: HistoryTurn[] = [];
  if (Array.isArray(b.history)) {
    for (const turn of b.history.slice(-MAX_HISTORY_TURNS)) {
      if (Array.isArray(turn) && typeof turn[0] === 'string' && typeof turn[1] === 'string') {
        history.push([turn[0].slice(0, MAX_MESSAGE_CHARS), turn[1].slice(0, MAX_MESSAGE_CHARS * 2)]);
      }
    }
  }

  const model = typeof b.model === 'string' && MODELS.includes(b.model) ? b.model : DEFAULT_MODEL;
  const clamp = (v: unknown, lo: number, hi: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

  return {
    message: b.message,
    history,
    thinking: b.thinking !== false,
    temperature: clamp(b.temperature, 0, 2, 1.0),
    top_p: clamp(b.top_p, 0, 1, 0.95),
    model,
  };
}

function buildMessages(body: ChatBody) {
  const msgs: { role: string; content: string }[] = [{ role: 'system', content: 'You are a helpful assistant.' }];
  for (const [user, assistant] of body.history) {
    if (user) msgs.push({ role: 'user', content: user });
    if (assistant) msgs.push({ role: 'assistant', content: assistant });
  }
  msgs.push({ role: 'user', content: body.message });
  return msgs;
}

export async function POST(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  if (!API_KEY) {
    return errorResponse(503, 'CHAT_NOT_CONFIGURED', 'Chưa cấu hình khóa API cho chatbot trên máy chủ.');
  }

  let parsed: ChatBody | string;
  try {
    parsed = parseBody(await req.json());
  } catch {
    return errorResponse(400, 'BAD_JSON', 'Không đọc được nội dung yêu cầu.');
  }
  if (typeof parsed === 'string') return errorResponse(400, 'BAD_REQUEST', parsed);
  const body = parsed;

  const started = Date.now();
  let upstream: Response;
  try {
    upstream = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        model: body.model,
        messages: buildMessages(body),
        stream: true,
        stream_options: { include_usage: true },
        temperature: body.temperature,
        top_p: body.top_p,
        max_tokens: MAX_TOKENS,
        chat_template_kwargs: { enable_thinking: body.thinking },
      }),
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
  } catch (err) {
    console.error('[api/chat] upstream connection failed', err instanceof Error ? err.name : err);
    return errorResponse(502, 'UPSTREAM_UNREACHABLE', 'Không kết nối được tới dịch vụ mô hình.');
  }

  if (!upstream.ok || !upstream.body) {
    const detail = (await upstream.text().catch(() => '')).slice(0, 300).split(API_KEY).join('[redacted]');
    console.warn('[api/chat] upstream HTTP', upstream.status, detail);
    return errorResponse(502, 'UPSTREAM_ERROR', `Dịch vụ mô hình trả về lỗi HTTP ${upstream.status}.`);
  }

  const encoder = new TextEncoder();
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      let buffer = '';
      let firstTokenAt: number | null = null;
      let usage: Record<string, number> | null = null;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (data === '[DONE]') continue;

            let payload: any;
            try {
              payload = JSON.parse(data);
            } catch {
              continue;
            }

            // Chunk usage đến cuối với `choices` rỗng, phải đọc trước khi bỏ qua chunk rỗng.
            if (payload?.usage) {
              usage = {
                prompt_tokens: payload.usage.prompt_tokens ?? 0,
                completion_tokens: payload.usage.completion_tokens ?? 0,
                total_tokens: payload.usage.total_tokens ?? 0,
              };
            }

            const delta = payload?.choices?.[0]?.delta;
            if (!delta) continue;
            const reasoning: string | undefined = delta.reasoning_content;
            const content: string | undefined = delta.content;
            if (!reasoning && !content) continue;

            if (firstTokenAt === null) firstTokenAt = Date.now();
            if (reasoning) send({ reasoning });
            if (content) send({ content });
          }
        }

        const totalS = (Date.now() - started) / 1000;
        if (usage) {
          send({
            usage: {
              model: body.model,
              ...usage,
              ttft_s: firstTokenAt === null ? null : round((firstTokenAt - started) / 1000, 3),
              total_s: round(totalS, 3),
              tok_per_s: usage.completion_tokens && totalS > 0 ? round(usage.completion_tokens / totalS, 2) : null,
            },
          });
        }
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        if (!req.signal.aborted) {
          console.error('[api/chat] stream failed', err instanceof Error ? err.name : err);
          send({ error: 'Kết nối tới mô hình bị gián đoạn. Vui lòng thử lại.' });
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* stream đã bị hủy từ phía client */
        }
        reader.releaseLock();
      }
    },
    cancel() {
      // Trình duyệt hủy (bấm Dừng): đóng luôn kết nối tới ModelBest để không tính thêm phí.
      void reader.cancel().catch(() => undefined);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}

function round(n: number, digits: number) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}
