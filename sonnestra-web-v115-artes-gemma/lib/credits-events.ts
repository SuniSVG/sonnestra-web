export const CREDITS_EVENT = 'sonnestra:credits-changed';

/** Báo cho mọi thành phần (navbar, trang tạo video) biết số dư vừa thay đổi. */
export function emitCredits(balance: number) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<number>(CREDITS_EVENT, { detail: balance }));
}
