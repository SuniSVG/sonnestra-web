import { NextRequest, NextResponse } from 'next/server';
import { Client, handle_file } from '@gradio/client';
import { requireServerUser } from '@/lib/supabase/server';
import { loadChatSettings } from '@/lib/chat/settings-db';
import { artesSystemPrompt } from '@/lib/artes/persona';
import { parseArtesBody } from '@/lib/artes/validate';
import { checkArtesRate } from '@/lib/artes/rate-limit';
import { buildPayload, classifySpaceError, extractAnswer, pickEndpoint, SPACE_BUDGET_MS, withBudget, type SpaceParam } from '@/lib/artes/space';

/**
 * Artes: chat với Qwen3.5-Omni qua Hugging Face Space.
 *
 * - Bắt buộc đăng nhập.
 * - Chỉ ĐỌC cài đặt chat (select). Không ghi Supabase, không lưu hội thoại, không trừ token.
 * - System prompt, temperature, top-p lấy từ cài đặt chat của người dùng.
 * - Tên endpoint và tham số lấy từ view_api() của Space lúc chạy, không đoán cứng.
 * - Không log nội dung tin nhắn. Chỉ log tên endpoint và tên tham số để chẩn đoán.
 */
const SPACE = (process.env.ARTES_SPACE || process.env.CHAT_SPACE || 'Qwen/Qwen3.5-Omni-Offline-Demo').trim();
const SPACE_TOKEN = process.env.ARTES_SPACE_HF_TOKEN || process.env.CHAT_SPACE_HF_TOKEN || '';
const TOP_K = 20;

/**
 * Cache trong bộ nhớ của instance: client đã kết nối và schema endpoint.
 * Tránh lặp lại view_api() và connect mỗi lượt. Lỗi thì xóa cache để lần sau kết nối lại.
 */
const CACHE_TTL_MS = 5 * 60_000;
let cache: { client: any; endpoint: string; params: SpaceParam[]; at: number } | null = null;

async function getSpace() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache;
  const client: any = await Client.connect(SPACE, SPACE_TOKEN ? { token: SPACE_TOKEN as `hf_${string}` } : {});
  const api: any = await client.view_api();
  const endpoints = Object.keys(api?.named_endpoints ?? {});
  const endpoint = pickEndpoint(endpoints);
  if (!endpoint) throw new Error(`Không tìm thấy endpoint chat. Có: ${endpoints.join(', ')}`);
  const params: SpaceParam[] = api.named_endpoints[endpoint]?.parameters ?? [];
  cache = { client, endpoint, params, at: Date.now() };
  return cache;
}

function userMessageFor(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  const kind = classifySpaceError(text);
  if (kind === 'timeout') return 'Artes cần nhiều thời gian hơn bình thường. Bạn thử hỏi ngắn hơn hoặc gửi lại sau ít phút nhé.';
  if (kind === 'warming') return 'Dịch vụ AI của Artes đang khởi động lại hoặc đang bận. Bạn thử lại sau ít phút nhé.';
  return 'Artes chưa trả lời được lúc này. Bạn thử lại sau ít phút nhé.';
}

function errorResponse(status: number, code: string, message: string, headers?: Record<string, string>) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

/** Tách phần <think>…</think> nếu model trả về. */
function splitThink(text: string): string {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith('<think>')) return text;
  const rest = trimmed.slice('<think>'.length);
  const close = rest.indexOf('</think>');
  if (close === -1) return '';
  return rest.slice(close + '</think>'.length);
}

export async function POST(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;

  const rate = checkArtesRate(auth.user.id);
  if (!rate.ok) {
    return errorResponse(429, 'RATE_LIMITED', `Bạn gửi hơi nhanh. Thử lại sau ${rate.retryAfterS} giây nhé.`, {
      'Retry-After': String(rate.retryAfterS),
    });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return errorResponse(400, 'BAD_REQUEST', 'Không đọc được nội dung yêu cầu.');
  }
  const parsed = parseArtesBody(raw);
  if (!parsed.ok) return errorResponse(400, 'BAD_REQUEST', parsed.error);

  const settings = await loadChatSettings(auth.user.id);
  const system = artesSystemPrompt(settings.system_prompt);
  const { message, history, attachment } = parsed.value;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      try {
        const space = await getSpace();

        const file = attachment ? handle_file(new Blob([Buffer.from(attachment.base64, 'base64')], { type: attachment.mime })) : null;
        const payload = buildPayload(space.params, {
          message,
          history,
          system,
          temperature: settings.temperature,
          top_p: settings.top_p,
          top_k: TOP_K,
          attachment: attachment ? { kind: attachment.kind, file } : null,
        });

        const result: any = await withBudget(space.client.predict(space.endpoint, payload), SPACE_BUDGET_MS);
        const answer = extractAnswer(result?.data);
        if (!answer) throw new Error('Space trả về nội dung không đọc được.');
        const content = splitThink(answer).trim();
        if (!content) throw new Error('Space trả về nội dung rỗng.');

        send({ content });
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        if (!req.signal.aborted) {
          cache = null; // lần sau kết nối lại
          console.error('[api/artes] space failed', err instanceof Error ? err.name : err, err instanceof Error ? err.message.slice(0, 300) : '');
          send({ error: userMessageFor(err) });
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
