import { NextRequest, NextResponse } from 'next/server';
import { requireServerUser } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  DEFAULT_SYSTEM_PROMPT,
  MAX_SYSTEM_PROMPT_CHARS,
  chatSettingsPatchSchema,
  cleanSystemPrompt,
  mergeSettings,
  type ChatSettings,
} from '@/lib/chat/settings-core';
import { loadChatSettings, saveChatSettings } from '@/lib/chat/settings-db';

/** Cấu hình chat là dữ liệu riêng tư của từng người: không cho cache trung gian lưu lại. */
const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store' };

function payload(settings: ChatSettings) {
  return {
    settings,
    defaults: { system_prompt: DEFAULT_SYSTEM_PROMPT },
    limits: { system_prompt_chars: MAX_SYSTEM_PROMPT_CHARS },
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const settings = await loadChatSettings(auth.user.id);
  return NextResponse.json(payload(settings), { headers: PRIVATE_HEADERS });
}

export async function PUT(req: NextRequest) {
  const auth = await requireServerUser(req);
  if ('response' in auth) return auth.response;
  const userId = auth.user.id;

  const rate = checkRateLimit(`chat-settings:${userId}`, 30, 60 * 1000);
  if (!rate.success) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Bạn lưu quá nhanh. Vui lòng đợi một lát rồi thử lại.' } },
      { status: 429, headers: PRIVATE_HEADERS }
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'BAD_JSON', message: 'Không đọc được nội dung yêu cầu.' } },
      { status: 400, headers: PRIVATE_HEADERS }
    );
  }

  const parsed = chatSettingsPatchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'INVALID_SETTINGS', message: 'Cài đặt không hợp lệ. Kiểm tra độ dài chỉ dẫn và khoảng giá trị.' } },
      { status: 400, headers: PRIVATE_HEADERS }
    );
  }

  const patch = {
    ...parsed.data,
    ...(parsed.data.system_prompt !== undefined
      ? { system_prompt: cleanSystemPrompt(parsed.data.system_prompt) }
      : {}),
  };

  const current = await loadChatSettings(userId);
  const next = mergeSettings(current, patch);

  try {
    await saveChatSettings(userId, next);
  } catch (err) {
    console.error('[api/chat/settings PUT]', err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: { code: 'SAVE_FAILED', message: 'Không lưu được cài đặt. Vui lòng thử lại.' } },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  }

  return NextResponse.json(payload(next), { headers: PRIVATE_HEADERS });
}
