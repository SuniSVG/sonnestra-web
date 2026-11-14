import { apiError } from '@/lib/api-v1/respond';

/** Đường dẫn không tồn tại dưới /api/v1 luôn trả JSON 404, không trả trang HTML. */
async function notFound() {
  return apiError(404, 'NOT_FOUND', 'Đường dẫn API không tồn tại. Xem tài liệu tại /api/v1/openapi.json.');
}

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
