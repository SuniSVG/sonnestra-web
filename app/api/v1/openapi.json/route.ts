import { NextResponse } from 'next/server';
import { OPENAPI_SPEC } from '@/lib/api-v1/openapi';

/** Đặc tả OpenAPI công khai, không cần API key. */
export function GET() {
  return NextResponse.json(OPENAPI_SPEC, {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
}
