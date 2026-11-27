/**
 * Phân loại lỗi khi tạo tác vụ thành mã HTTP và mã lỗi API.
 * File này không import gì, để test chạy được độc lập (không cần Supabase).
 */

export interface JobFailure {
  status: number;
  code: string;
  message: string;
}

export function classifyJobCreateError(message: string): JobFailure {
  if (message.includes('MAX_CONCURRENT_EXCEEDED')) {
    return {
      status: 429,
      code: 'MAX_CONCURRENT_EXCEEDED',
      message: message.replace('MAX_CONCURRENT_EXCEEDED: ', ''),
    };
  }
  if (message.includes('INVALID_INPUT: Số credit')) {
    return { status: 400, code: 'INVALID_INPUT', message: 'Số credit của tác vụ không hợp lệ.' };
  }
  if (message.includes('INSUFFICIENT_CREDITS')) {
    return {
      status: 402,
      code: 'INSUFFICIENT_CREDITS',
      message: 'Số dư credit không đủ để thực hiện tác vụ này. Vui lòng nạp thêm credit.',
    };
  }
  return { status: 500, code: 'JOB_CREATION_FAILED', message };
}
