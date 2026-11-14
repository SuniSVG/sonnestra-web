'use client';

import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALES, type Locale } from '@/lib/i18n/config';
import { translate } from '@/lib/i18n/translate';
import type { MessageKey } from '@/lib/i18n/messages';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Nhận ngôn ngữ đã xác định ở server (root layout) và đưa xuống toàn bộ cây component. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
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

/** Nút chọn ngôn ngữ. Lưu cookie rồi tải lại để server dựng lại trang đúng ngôn ngữ. */
export function LocaleSwitch({ className = '' }: { className?: string }) {
  const locale = useLocale();
  const t = useT();

  const choose = (next: Locale) => {
    if (next === locale) return;
    writeLocaleCookie(next);
    window.location.reload();
  };

  const options = useMemo(() => LOCALES, []);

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
            aria-pressed={active}
            onClick={() => choose(code)}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              active ? 'bg-[#FF9F1C] text-[#0B1220]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
