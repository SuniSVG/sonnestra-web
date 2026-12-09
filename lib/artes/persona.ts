import { effectiveSystemPrompt } from '../chat/settings-core';

/**
 * Artes dùng đúng chỉ dẫn hệ thống của tab Chat (cài đặt của người dùng hoặc mặc định).
 * Chỉ thêm đúng một dòng tên để model biết mình là Artes. Không đổi nội dung còn lại.
 */
export const ARTES_NAME = 'Artes';
export const ARTES_NAME_LINE = `Tên của bạn là ${ARTES_NAME}.`;

export function artesSystemPrompt(chatPrompt: unknown): string {
  return `${effectiveSystemPrompt(chatPrompt)}\n\n${ARTES_NAME_LINE}`;
}
