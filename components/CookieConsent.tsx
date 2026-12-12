'use client';

import React, { useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';

export const CONSENT_KEY = 'sn_cookie_consent';
type Choice = 'granted' | 'denied';

/** Cập nhật Consent Mode của Google. gtag được khởi tạo trong layout trước khi GTM tải. */
export function applyConsent(choice: Choice) {
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  w.gtag?.('consent', 'update', {
    analytics_storage: choice,
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
}

function readStoredChoice(): Choice | null {
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

/** Banner đồng ý cookie. Chỉ hiện khi người dùng chưa chọn; lựa chọn được ghi nhớ trên trình duyệt. */
export default function CookieConsent() {
  const en = useLocale() !== 'vi';
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stored = readStoredChoice();
    if (stored) {
      applyConsent(stored);
    } else if (!/^(\/en)?\/embed\//.test(window.location.pathname)) {
      // Trang nhúng (iframe trên site khác) không hiện banner: không che video, analytics giữ mặc định "denied"
      setVisible(true);
    }
  }, []);

  const choose = (choice: Choice) => {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Trình duyệt chặn lưu trữ: vẫn áp dụng cho phiên hiện tại
    }
    applyConsent(choice);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={en ? 'Cookie notice' : 'Thông báo cookie'}
      className="glass animate-fade-up fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[60] rounded-2xl p-5"
    >
      <p className="text-sm font-semibold">{en ? 'Cookies and analytics' : 'Cookie và phân tích'}</p>
      <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
        {en
          ? 'This website uses cookies needed for sign-in. Analytics cookies (Google Tag Manager) are enabled only if you accept.'
          : 'Website dùng cookie cần thiết để đăng nhập. Cookie phân tích (Google Tag Manager) chỉ được bật khi bạn chấp nhận.'}{' '}
        {en ? 'Learn more in our ' : 'Xem thêm trong'}{' '}
        <Link href="/privacy" className="text-[#FF9F1C] hover:underline">{en ? 'Privacy Policy' : 'Chính sách bảo mật'}</Link>.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => choose('denied')} className="btn-secondary btn-sm">
          {en ? 'Decline' : 'Từ chối'}
        </button>
        <button type="button" onClick={() => choose('granted')} className="btn-primary btn-sm">
          {en ? 'Accept' : 'Chấp nhận'}
        </button>
      </div>
    </div>
  );
}
