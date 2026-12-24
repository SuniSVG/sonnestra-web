'use client';

import React, { useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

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
  const locale = useLocale();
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
      aria-label={pick(locale, { en: 'Cookie notice', vi: 'Thông báo cookie', zh: 'Cookie 通知' })}
      className="glass animate-fade-up fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[60] rounded-2xl p-5"
    >
      <p className="text-sm font-semibold">{pick(locale, { en: 'Cookies and analytics', vi: 'Cookie và phân tích', zh: 'Cookie 与分析' })}</p>
      <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
        {pick(locale, { en: 'This website uses cookies needed for sign-in. Analytics cookies (Google Tag Manager) are enabled only if you accept.', vi: 'Website dùng cookie cần thiết để đăng nhập. Cookie phân tích (Google Tag Manager) chỉ được bật khi bạn chấp nhận.', zh: '本网站使用登录所需的 Cookie。仅当你接受后，才会启用分析类 Cookie（Google Tag Manager）。' })}{' '}
        {pick(locale, { en: 'Learn more in our ', vi: 'Xem thêm trong', zh: '详情请阅读我们的' })}{' '}
        <Link href="/privacy" className="text-[#FF9F1C] hover:underline">{pick(locale, { en: 'Privacy Policy', vi: 'Chính sách bảo mật', zh: '隐私政策' })}</Link>.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => choose('denied')} className="btn-secondary btn-sm">
          {pick(locale, { en: 'Decline', vi: 'Từ chối', zh: '拒绝' })}
        </button>
        <button type="button" onClick={() => choose('granted')} className="btn-primary btn-sm">
          {pick(locale, { en: 'Accept', vi: 'Chấp nhận', zh: '接受' })}
        </button>
      </div>
    </div>
  );
}
