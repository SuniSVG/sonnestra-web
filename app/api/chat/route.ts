import { NextRequest, NextResponse } from 'next/server';
import { Client } from '@gradio/client';
import { requireServerUser } from '@/lib/supabase/server';
import { estimateTokens } from '@/lib/chat/tokenCounter';
import { loadChatSettings } from '@/lib/chat/settings-db';
import { effectiveSystemPrompt } from '@/lib/chat/settings-core';

/**
 * Chat với Qwen3.5-Omni qua Hugging Face Space (endpoint /chat_predict, chỉ dùng văn bản).
 * Space không trả về số token nên token là ƯỚC TÍNH. Chỉ dẫn hệ thống lấy từ Supabase theo người dùng.
 * Route này yêu cầu đăng nhập vì mỗi lượt gọi tốn tài nguyên của Space.
 */
const SPACE = (process.env.CHAT_SPACE || 'Qwen/Qwen3.5-Omni-Offline-Demo').trim();
const SPACE_TOKEN = process.env.CHAT_SPACE_HF_TOKEN || '';
/** Tham số lấy mẫu khuyến nghị của Qwen cho văn bản. */
const TOP_K = 20;

const MAX_MESSAGE_CHARS = 8_000;
const MAX_HISTORY_TURNS = 20;
/** Phần trả lời trước đó được gửi lại làm ngữ cảnh, cần đủ dài để không mất nội dung. */
const MAX_ASSISTANT_CHARS = 120_000;

type HistoryTurn = [string, string];

interface ChatBody {
  message: string;
  history: HistoryTurn[];
  temperature: number;
  top_p: number;
}

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Trạng thái sẵn sàng. Không trả về tên model hay nhà cung cấp. */
export async function GET(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  return NextResponse.json({ ready: true }, { headers: { 'Cache-Control': 'no-store' } });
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

  const clamp = (v: unknown, lo: number, hi: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

  return {
    message: b.message,
    history,
    temperature: clamp(b.temperature, 0, 2, 1.0),
    top_p: clamp(b.top_p, 0, 1, 0.95),
  };
}

/** Tách phần <think>…</think> nếu model trả về (Qwen không tách sẵn). */
function splitThink(text: string): { reasoning: string; content: string } {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith('<think>')) return { reasoning: '', content: text };
  const rest = trimmed.slice('<think>'.length);
  const close = rest.indexOf('</think>');
  if (close === -1) return { reasoning: rest, content: '' };
  return { reasoning: rest.slice(0, close), content: rest.slice(close + '</think>'.length) };
}

function round(n: number, digits: number) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function qwenResponse(body: ChatBody, req: NextRequest, system: string): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      const started = Date.now();
      // Prompt gồm chỉ dẫn + lịch sử + tin nhắn mới. Đây là ước lượng, không phải số đếm của model.
      const promptTokens = estimateTokens(
        [system, ...body.history.flatMap(([u, a]) => [u, a]), body.message].join('\n'),
      );
      try {
        const client = await Client.connect(SPACE, SPACE_TOKEN ? { token: SPACE_TOKEN as `hf_${string}` } : {});
        const historyMessages = body.history.flatMap(([u, a]) => [
          { role: 'user', content: u },
          { role: 'assistant', content: a },
        ]);
        const result: any = await client.predict('/chat_predict', {
          text: body.message,
          audio: null,
          image: null,
          video: null,
          history: historyMessages,
          system_prompt: system,
          temperature: body.temperature,
          top_p: body.top_p,
          top_k: TOP_K,
        });
        const raw = typeof result?.data?.[0] === 'string' ? result.data[0] : '';
        const { reasoning, content } = splitThink(raw);
        if (!content.trim() && !reasoning.trim()) {
          throw new Error('Space trả về nội dung rỗng.');
        }

        if (reasoning) send({ reasoning });
        if (content) send({ content });

        const totalS = (Date.now() - started) / 1000;
        const reasoningTokens = estimateTokens(reasoning);
        const answerTokens = estimateTokens(content);
        const outputTokens = reasoningTokens + answerTokens;
        send({
          usage: {
            measured: 'estimate',
            prompt_tokens: promptTokens,
            completion_tokens: outputTokens,
            reasoning_tokens: reasoningTokens,
            answer_tokens: answerTokens,
            total_tokens: promptTokens + outputTokens,
            ttft_s: null,
            total_s: round(totalS, 3),
            tok_per_s: totalS > 0 ? round(outputTokens / totalS, 2) : null,
          },
        });
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        if (!req.signal.aborted) {
          console.error('[api/chat] qwen space failed', err instanceof Error ? err.name : err);
          send({ error: 'Không lấy được câu trả lời từ Qwen3.5-Omni. Space có thể đang khởi động lại, hãy thử lại sau ít phút.' });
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

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return errorResponse(400, 'BAD_REQUEST', 'Không đọc được nội dung yêu cầu.');
  }
  const parsed = parseBody(raw);
  if (typeof parsed === 'string') return errorResponse(400, 'BAD_REQUEST', parsed);

  const settings = await loadChatSettings(auth.user.id);
  return qwenResponse(parsed, req, effectiveSystemPrompt(settings.system_prompt));
}
