/**
 * Mã quà tặng: chuẩn hóa, sinh mã và thông báo cho người dùng.
 * Module thuần (không import máy chủ) nên dùng được ở cả trình duyệt, API và test.
 * Quy tắc chuẩn hóa PHẢI khớp hàm SQL normalize_redeem_code trong migration 026.
 */

/** Dạng chuẩn hóa lưu trong DB: chữ HOA và số, 4-32 ký tự. */
export const REDEEM_CODE_RE = /^[A-Z0-9]{4,32}$/;

/** Bỏ mọi ký tự không phải chữ/số rồi viết HOA. "camon-2026 " -> "CAMON2026". */
export function normalizeRedeemCode(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

/** Hiển thị cho dễ đọc: nhóm 4 ký tự bằng dấu gạch. "ABCD1234" -> "ABCD-1234". */
export function formatRedeemCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}

/** Bỏ 0/O/1/I/L để người dùng không nhầm khi gõ tay. */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * Sinh mã ngẫu nhiên an toàn (crypto). 8 ký tự ~ 40 bit: cùng giới hạn nhập sai,
 * việc đoán mã là không khả thi. `randomBytes` truyền vào để test được.
 */
export function generateRedeemCode(length = 8, randomBytes?: (n: number) => Uint8Array): string {
  const rnd = randomBytes ?? ((n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n)));
  const limit = 256 - (256 % CODE_ALPHABET.length); // bỏ giá trị lệch để mỗi ký tự đều xác suất như nhau
  let out = '';
  while (out.length < length) {
    for (const b of rnd(length * 2)) {
      if (b >= limit) continue;
      out += CODE_ALPHABET[b % CODE_ALPHABET.length];
      if (out.length === length) break;
    }
  }
  return out;
}

export type RedeemStatus =
  | 'ok'
  | 'invalid'
  | 'expired'
  | 'exhausted'
  | 'already_redeemed'
  | 'not_eligible'
  | 'locked'
  | 'rate_limited'
  | 'daily_limit'
  | 'lifetime_limit'
  | 'user_not_found';

export type RedeemRequirement = 'purchase' | 'min_orders' | 'min_spend' | 'pack' | 'plan' | 'account_age';

/** Kết quả hàm SQL redeem_code. */
export interface RedeemResult {
  status: RedeemStatus;
  tokens?: number;
  new_balance?: number;
  expires_at?: string | null;
  requirement?: RedeemRequirement;
  need?: number;
  have?: number;
  packs?: string[];
  limit?: number;
  retry_after_seconds?: number;
}

/** Mã HTTP cho từng trạng thái (ok = 200). */
export function redeemHttpStatus(status: RedeemStatus): number {
  switch (status) {
    case 'ok':
      return 200;
    case 'locked':
    case 'rate_limited':
      return 429;
    case 'not_eligible':
    case 'already_redeemed':
    case 'exhausted':
    case 'daily_limit':
    case 'lifetime_limit':
      return 409;
    case 'expired':
      return 410;
    case 'user_not_found':
      return 404;
    default:
      return 400; // invalid
  }
}

function waitText(seconds: number | undefined, en: boolean): string {
  const s = Math.max(1, Math.round(seconds ?? 60));
  if (s < 90) return en ? `${s} seconds` : `${s} giây`;
  if (s < 5400) {
    const m = Math.ceil(s / 60);
    return en ? `${m} minutes` : `${m} phút`;
  }
  const h = Math.ceil(s / 3600);
  return en ? `${h} hours` : `${h} giờ`;
}

function money(n: number | undefined, en: boolean): string {
  return `${(n ?? 0).toLocaleString(en ? 'en-US' : 'vi-VN')}${en ? ' VND' : 'đ'}`;
}

/** Lý do chưa đủ điều kiện, nói rõ người dùng cần làm gì. */
export function requirementMessage(r: RedeemResult, en = false): string {
  switch (r.requirement) {
    case 'purchase':
      return en
        ? 'This code is for customers who have purchased before. Buy any token pack or plan, then enter the code again.'
        : 'Mã này dành cho khách đã từng mua hàng. Hãy mua một gói token hoặc gói thành viên bất kỳ rồi nhập lại mã.';
    case 'min_orders':
      return en
        ? `This code requires at least ${r.need} paid orders (you have ${r.have ?? 0}).`
        : `Mã này yêu cầu đã thanh toán tối thiểu ${r.need} đơn (bạn hiện có ${r.have ?? 0} đơn).`;
    case 'min_spend':
      return en
        ? `This code requires at least ${money(r.need, en)} in total purchases (you have ${money(r.have, en)}).`
        : `Mã này yêu cầu tổng số tiền đã mua tối thiểu ${money(r.need, en)} (bạn hiện có ${money(r.have, en)}).`;
    case 'pack':
      return en
        ? 'This code is only for customers who bought a specific pack or plan.'
        : 'Mã này chỉ dành cho khách đã mua một gói cụ thể.';
    case 'plan':
      return en
        ? 'This code requires an active membership plan.'
        : 'Mã này yêu cầu bạn đang có gói thành viên còn hạn.';
    case 'account_age':
      return en
        ? `Your account is too new for this code. Try again in ${waitText(r.retry_after_seconds, en)}.`
        : `Tài khoản của bạn còn quá mới để dùng mã này. Hãy thử lại sau ${waitText(r.retry_after_seconds, en)}.`;
    default:
      return en ? 'Your account does not meet the conditions for this code.' : 'Tài khoản của bạn chưa đủ điều kiện dùng mã này.';
  }
}

/** Thông báo tiếng Việt của máy chủ (máy chủ luôn trả tiếng Việt; trình duyệt tự dịch khi chọn EN). */
export function redeemMessage(r: RedeemResult, en = false): string {
  switch (r.status) {
    case 'ok':
      return en
        ? `Success! ${(r.tokens ?? 0).toLocaleString('en-US')} tokens were added to your account.`
        : `Thành công! Đã cộng ${(r.tokens ?? 0).toLocaleString('vi-VN')} token vào tài khoản.`;
    case 'invalid':
      return en ? 'This code is not valid. Please check it and try again.' : 'Mã không hợp lệ. Vui lòng kiểm tra lại.';
    case 'expired':
      return en ? 'This code has expired.' : 'Mã này đã hết hạn.';
    case 'exhausted':
      return en ? 'This code has reached its redemption limit.' : 'Mã này đã hết lượt sử dụng.';
    case 'already_redeemed':
      return en ? 'You have already used this code.' : 'Bạn đã dùng mã này rồi.';
    case 'not_eligible':
      return requirementMessage(r, en);
    case 'locked':
      return en
        ? `Too many incorrect codes. Please wait ${waitText(r.retry_after_seconds, en)} before trying again.`
        : `Bạn nhập sai quá nhiều lần. Vui lòng đợi ${waitText(r.retry_after_seconds, en)} rồi thử lại.`;
    case 'rate_limited':
      return en
        ? `Too many attempts. Please try again in ${waitText(r.retry_after_seconds, en)}.`
        : `Bạn thử quá nhiều lần. Vui lòng thử lại sau ${waitText(r.retry_after_seconds, en)}.`;
    case 'daily_limit':
      return en
        ? `You can redeem at most ${r.limit ?? 0} codes per day. Please come back tomorrow.`
        : `Mỗi ngày bạn chỉ nhận tối đa ${r.limit ?? 0} mã. Hãy quay lại vào ngày mai.`;
    case 'lifetime_limit':
      return en
        ? 'You have reached the maximum number of codes for this account.'
        : 'Tài khoản của bạn đã đạt số mã tối đa được nhận.';
    default:
      return en ? 'Could not redeem the code.' : 'Không nhập được mã. Vui lòng thử lại.';
  }
}
