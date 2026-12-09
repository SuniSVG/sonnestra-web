import { NextRequest, NextResponse } from 'next/server';
import { Client } from '@gradio/client';
import { requireServerUser } from '@/lib/supabase/server';
import { estimateTokens } from '@/lib/chat/tokenCounter';
import { loadChatSettings } from '@/lib/chat/settings-db';
import { effectiveSystemPrompt } from '@/lib/chat/settings-core';

/**
 * Chat với mô hình MiniCPM qua API tương thích OpenAI của ModelBest.
 * Khóa API chỉ nằm trên máy chủ (MODELBEST_API_KEY), không bao giờ gửi về trình duyệt.
 * Route này yêu cầu đăng nhập vì mỗi lượt gọi tốn chi phí của nhà cung cấp.
 */

/**
 * Nguồn trả lời:
 *  - space (mặc định): gọi endpoint /predict của Hugging Face Space bằng @gradio/client.
 *  - modelbest: gọi trực tiếp API ModelBest (cần MODELBEST_API_KEY).
 */
const BACKEND = (process.env.CHAT_BACKEND || 'space').toLowerCase() === 'modelbest' ? 'modelbest' : 'space';
const SPACE_URL = (process.env.CHAT_SPACE_URL || 'https://openbmb-minicpm5-15b-a2-5b-demo.hf.space').replace(/\/+$/, '');
const SPACE_TOKEN = process.env.CHAT_SPACE_HF_TOKEN || '';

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
/** Phần trả lời trước đó được gửi lại khi tự tiếp tục, cần đủ dài để không mất nội dung. */
const MAX_ASSISTANT_CHARS = 120_000;
/** Lỗi do hết token/độ dài của Space: coi là bị cắt và tự tiếp tục. */
const TOKEN_LIMIT_RE = /token|length|limit|reached/i;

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
  // Không trả về tên model hay nhà cung cấp: giao diện không được phép hiển thị chúng.
  return NextResponse.json(
    { ready: BACKEND === 'space' || Boolean(API_KEY) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

async function readBody(req: NextRequest): Promise<ChatBody | string> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return 'Không đọc được nội dung yêu cầu.';
  }
  return parseBody(raw);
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
        history.push([turn[0].slice(0, MAX_MESSAGE_CHARS), turn[1].slice(0, MAX_ASSISTANT_CHARS)]);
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

function buildMessages(body: ChatBody, system: string) {
  const msgs: { role: string; content: string }[] = [{ role: 'system', content: system }];
  for (const [user, assistant] of body.history) {
    if (user) msgs.push({ role: 'user', content: user });
    if (assistant) msgs.push({ role: 'assistant', content: assistant });
  }
  msgs.push({ role: 'user', content: body.message });
  return msgs;
}

/**
 * Space trả về chuỗi tích lũy (cả phần <think> lẫn câu trả lời), nên phải tách
 * phần suy nghĩ và phần trả lời rồi chỉ gửi phần mới cho trình duyệt.
 */
function splitCumulative(text: string): { reasoning: string; content: string } {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith('<think>')) return { reasoning: '', content: text };
  const rest = trimmed.slice('<think>'.length);
  const close = rest.indexOf('</think>');
  if (close === -1) return { reasoning: rest, content: '' };
  return { reasoning: rest.slice(0, close), content: rest.slice(close + '</think>'.length) };
}

function spaceResponse(body: ChatBody, req: NextRequest, system: string): Response {
  const started = Date.now();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      let job: ReturnType<Awaited<ReturnType<typeof Client.connect>>['submit']> | null = null;
      let firstTokenAt: number | null = null;
      let truncated = false;
      let prevReasoning = '';
      let prevContent = '';
      // Prompt gồm system + lịch sử + tin nhắn mới. Đây là ước lượng gần đúng, không tính các token đặc biệt của chat template.
      const promptText = [system, ...body.history.flatMap(([u, a]) => [u, a]), body.message].join('\n');
      const promptTokens = estimateTokens(promptText);
      try {
        const client = await Client.connect(SPACE_URL, {
          ...(SPACE_TOKEN ? { token: SPACE_TOKEN as `hf_${string}` } : {}),
        });
        // Endpoint của Space không có vai trò system: chỉ dẫn được đưa vào như lượt đầu của lịch sử.
        const history: [string, string][] = [[system, 'Understood.'], ...body.history];
        job = client.submit('/predict', {
          message: body.message,
          history,
          thinking_mode: body.thinking,
          temperature: body.temperature,
          top_p: body.top_p,
        });
        const current = job;
        req.signal.addEventListener('abort', () => {
          void current.cancel().catch(() => undefined);
        });

        for await (const event of current) {
          const msg = event as { type: string; data?: unknown[]; stage?: string; message?: string };
          if (msg.type === 'status' && msg.stage === 'error') {
            throw new Error(msg.message || 'Space báo lỗi.');
          }
          if (msg.type !== 'data' || !Array.isArray(msg.data) || typeof msg.data[0] !== 'string') continue;

          const { reasoning, content } = splitCumulative(msg.data[0]);
          if (firstTokenAt === null && (reasoning || content)) firstTokenAt = Date.now();
          if (reasoning.length > prevReasoning.length) {
            send({ reasoning: reasoning.slice(prevReasoning.length) });
            prevReasoning = reasoning;
          }
          if (content.length > prevContent.length) {
            send({ content: content.slice(prevContent.length) });
            prevContent = content;
          }
        }

        // Suy nghĩ kết thúc mà không có câu trả lời: hết token giữa chừng.
        if (!prevContent.trim() && prevReasoning.trim()) truncated = true;
        if (truncated) send({ truncated: true });
        // Space không báo số token, nên tự ước tính bằng bộ đếm trong dự án: phần suy nghĩ và phần trả lời riêng.
        const totalS = (Date.now() - started) / 1000;
        const reasoningTokens = estimateTokens(prevReasoning);
        const answerTokens = estimateTokens(prevContent);
        const outputTokens = reasoningTokens + answerTokens;
        const totalTokens = promptTokens + outputTokens;
        send({
          usage: {
            measured: 'estimate',
            prompt_tokens: promptTokens,
            completion_tokens: outputTokens,
            reasoning_tokens: reasoningTokens,
            answer_tokens: answerTokens,
            total_tokens: totalTokens,
            ttft_s: firstTokenAt === null ? null : round((firstTokenAt - started) / 1000, 3),
            total_s: round(totalS, 3),
            tok_per_s: totalS > 0 ? round(outputTokens / totalS, 2) : null,
          },
        });
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        if (!req.signal.aborted) {
          const detail = err instanceof Error ? err.message : '';
          if (TOKEN_LIMIT_RE.test(detail)) {
            send({ truncated: true });
          } else {
            console.error('[api/chat] space failed', err instanceof Error ? err.name : err);
            send({ error: 'Không lấy được câu trả lời từ Space. Space có thể đang khởi động lại, hãy thử lại sau ít phút.' });
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* client đã hủy */
        }
      }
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

export async function POST(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  if (BACKEND === 'space') {
    const spaceBody = await readBody(req);
    if (typeof spaceBody === 'string') return errorResponse(400, 'BAD_REQUEST', spaceBody);
    const settings = await loadChatSettings(auth.user.id);
    return spaceResponse(spaceBody, req, effectiveSystemPrompt(settings.system_prompt));
  }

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
  const settings = await loadChatSettings(auth.user.id);
  const system = effectiveSystemPrompt(settings.system_prompt);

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
        messages: buildMessages(body, system),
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
      let truncated = false;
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

            // finish_reason = 'length' nghĩa là hết max_tokens giữa chừng.
            if (payload?.choices?.[0]?.finish_reason === 'length') truncated = true;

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
        if (truncated) send({ truncated: true });
        if (usage) {
          send({
            usage: {
              measured: 'api',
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
