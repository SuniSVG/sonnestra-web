'use client';

import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { DEFAULT_LOCALE, HTML_LANG, LOCALE_COOKIE, LOCALE_PREFIX, LOCALES, type Locale } from '@/lib/i18n/config';
import { translate } from '@/lib/i18n/translate';
import type { MessageKey } from '@/lib/i18n/messages';
import { installApiErrorTranslation } from '@/lib/i18n/api-error-translator';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Nhận ngôn ngữ đã xác định ở server (root layout) và đưa xuống toàn bộ cây component. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  // Dịch thông báo lỗi API theo ngôn ngữ (idempotent, chạy trước mọi lời gọi fetch của con)
  installApiErrorTranslation(locale !== 'vi');
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** Hàm dịch theo ngôn ngữ hiện tại: t('nav.home'), t('apikeys.desc', { max: 10 }). */
export function useT() {
  const locale = useLocale();
  return useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale]
  );
}

/** Ghi cookie lựa chọn ngôn ngữ, một năm, dùng được cho mọi đường dẫn. */
function writeLocaleCookie(value: Locale) {
  const secure = window.location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${LOCALE_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax${secure}`;
}

/** Nút chọn ngôn ngữ (VI / EN / 中文). Lưu cookie rồi chuyển sang đúng tiền tố URL để mỗi bản có địa chỉ riêng. */
export function LocaleSwitch({ className = '' }: { className?: string }) {
  const locale = useLocale();
  const t = useT();

  const choose = (next: Locale) => {
    if (next === locale) return;
    writeLocaleCookie(next);
    const bare = window.location.pathname.replace(/^\/(en|zh)(?=\/|$)/, '') || '/';
    const prefix = LOCALE_PREFIX[next];
    const target = prefix ? (bare === '/' ? prefix : `${prefix}${bare}`) : bare;
    window.location.href = `${target}${window.location.search}${window.location.hash}`;
  };

  const options = useMemo(() => LOCALES, []);
  const LABEL: Record<Locale, string> = { vi: 'VI', en: 'EN', zh: '中文' };

  return (
    <div
      role="group"
      aria-label={t('locale.label')}
      className={`inline-flex items-center rounded-full border border-[#26324D] bg-[#0B1220]/60 p-0.5 text-[11px] font-semibold ${className}`}
    >
      {options.map((code) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            lang={HTML_LANG[code]}
            aria-pressed={active}
            onClick={() => choose(code)}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              active ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {LABEL[code]}
          </button>
        );
      })}
    </div>
  );
}
