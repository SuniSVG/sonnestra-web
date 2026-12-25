import { NextResponse } from 'next/server';
import { USER_MESSAGES } from './errors';
import type { ArtesErrorCode } from './types';

const STATUS: Record<ArtesErrorCode, number> = {
  unauthorized: 401,
  bad_request: 400,
  not_found: 404,
  rate_limited: 429,
  not_configured: 500,
  upstream_unavailable: 503,
  upstream_timeout: 504,
  upstream_schema: 502,
  upstream_error: 502,
  voice_too_large: 413,
  insufficient_credits: 402,
  daily_limit: 429,
  internal: 500,
};

/** Trả lỗi JSON thống nhất: { error: { code, message } }. Không lộ chi tiết nội bộ. */
export function jsonError(code: ArtesErrorCode, status = STATUS[code]) {
  return NextResponse.json({ error: { code, message: USER_MESSAGES[code] } }, { status });
}
