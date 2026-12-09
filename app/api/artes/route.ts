import { NextRequest, NextResponse } from 'next/server';
import { Client } from '@gradio/client';
import { requireServerUser } from '@/lib/supabase/server';
import { loadChatSettings } from '@/lib/chat/settings-db';
import { artesSystemPrompt } from '@/lib/artes/persona';
import { parseArtesBody } from '@/lib/artes/validate';
import { checkArtesRate } from '@/lib/artes/rate-limit';

/**
 * Artes: chat với Qwen3.5-Omni qua Hugging Face Space (/chat_predict, chỉ văn bản).
 *
 * Ràng buộc của v106:
 * - Bắt buộc đăng nhập.
 * - Chỉ DỌC cài đặt chat (select). Không ghi Supabase, không lưu hội thoại, không trừ token.
 * - System prompt và temperature / top-p lấy đúng từ cài đặt chat của người dùng.
 * - Không log nội dung tin nhắn, chỉ log tên lỗi.
 */
const SPACE = (process.env.ARTES_SPACE || process.env.CHAT_SPACE || 'Qwen/Qwen3.5-Omni-Offline-Demo').trim();
const SPACE_TOKEN = process.env.ARTES_SPACE_HF_TOKEN || process.env.CHAT_SPACE_HF_TOKEN || '';
const TOP_K = 20;

function errorResponse(status: number, code: string, message: string, headers?: Record<string, string>) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

/** Tách phần <think>…</think> nếu model trả về. Giống logic của tab Chat. */
function splitThink(text: string): { reasoning: string; content: string } {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith('<think>')) return { reasoning: '', content: text };
  const rest = trimmed.slice('<think>'.length);
  const close = rest.indexOf('</think>');
  if (close === -1) return { reasoning: rest, content: '' };
  return { reasoning: rest.slice(0, close), content: rest.slice(close + '</think>'.length) };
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

  // Chỉ đọc cài đặt chat. loadChatSettings chỉ thực hiện select.
  const settings = await loadChatSettings(auth.user.id);
  const system = artesSystemPrompt(settings.system_prompt);
  const { message, history } = parsed.value;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      try {
        const client = await Client.connect(SPACE, SPACE_TOKEN ? { token: SPACE_TOKEN as `hf_${string}` } : {});
        const historyMessages = history.flatMap(([u, a]) => [
          { role: 'user', content: u },
          { role: 'assistant', content: a },
        ]);
        const result: any = await client.predict('/chat_predict', {
          text: message,
          audio: null,
          image: null,
          video: null,
          history: historyMessages,
          system_prompt: system,
          temperature: settings.temperature,
          top_p: settings.top_p,
          top_k: TOP_K,
        });
        const raw = typeof result?.data?.[0] === 'string' ? result.data[0] : '';
        const { content } = splitThink(raw);
        if (!content.trim()) throw new Error('Space trả về nội dung rỗng.');
        // Phần suy nghĩ (nếu có) không gửi ra giao diện Artes
        send({ content: content.trim() });
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (err) {
        if (!req.signal.aborted) {
          console.error('[api/artes] space failed', err instanceof Error ? err.name : err);
          send({ error: 'Artes chưa trả lời được lúc này. Space có thể đang khởi động lại, bạn thử lại sau ít phút nhé.' });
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
