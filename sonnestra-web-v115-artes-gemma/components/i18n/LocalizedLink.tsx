'use client';

import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { useLocale } from './LocaleProvider';
import { localizePath, stripLocalePrefix, type Locale } from '@/lib/i18n/config';

export { localizePath, stripLocalePrefix };

/** Hàm dùng cho router.push / router.replace. */
export function useLocalizePath() {
  const locale = useLocale();
  return (href: string) => localizePath(href, locale);
}

type Props = ComponentProps<typeof NextLink>;

export default function LocalizedLink({ href, ...rest }: Props) {
  const locale = useLocale();
  const localized = typeof href === 'string' ? localizePath(href, locale) : href;
  return <NextLink href={localized} {...rest} />;
}
