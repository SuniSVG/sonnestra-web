import { NextResponse } from 'next/server';

/** Mọi phản hồi của /api/v1 đều có dạng { data } hoặc { error: { code, message } }. */

const BASE_HEADERS = { 'Cache-Control': 'no-store' };

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status, headers: BASE_HEADERS });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  headers: Record<string, string> = {}
) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { ...BASE_HEADERS, ...headers } }
  );
}
