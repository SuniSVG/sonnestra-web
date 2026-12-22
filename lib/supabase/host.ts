import { CHAT_HOST } from '../chat/host';
import { PLATFORM_HOST } from '../platform/host';

/**
 * Các tên miền phụ chỉ ĐỌC phiên đăng nhập (chat, platform). Chúng dùng chung cookie với tên miền chính,
 * nên nếu cũng làm mới token thì hai nơi sẽ cùng dùng một refresh token và gây lỗi refresh_token_already_used.
 * Tên miền chính (sonnestra.io.vn) là nơi duy nhất được làm mới và ghi cookie.
 */
export const SECONDARY_AUTH_HOSTS: readonly string[] = [CHAT_HOST, PLATFORM_HOST];

export function isSecondaryAuthHostname(hostname: string): boolean {
  return SECONDARY_AUTH_HOSTS.includes(hostname.toLowerCase());
}
