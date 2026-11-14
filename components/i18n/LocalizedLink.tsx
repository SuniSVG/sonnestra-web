'use client';

import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { useLocale } from './LocaleProvider';

const LOCALE_PREFIX_RE = /^\/(en|vi)(?=\/|$)/;

/**
 * Thêm tiền tố /en cho đường dẫn nội bộ khi người dùng đang xem tiếng Anh.
 * Nhờ vậy mọi liên kết trong trang tiếng Anh vẫn giữ bản /en, và trình thu thập đi theo đúng cấu trúc đó.
 * API, đường dẫn tuyệt đối có giao thức, liên kết neo (#) và đường dẫn đã có tiền tố thì giữ nguyên.
 */
export function localizePath(href: string, en: boolean): string {
  if (!en || !href.startsWith('/') || href.startsWith('//')) return href;
  if (href.startsWith('/api/')) return href;
  if (LOCALE_PREFIX_RE.test(href)) return href;
  return href === '/' ? '/en' : `/en${href}`;
}

/** Bỏ tiền tố /en khỏi đường dẫn đang mở, dùng để so sánh mục menu đang chọn. */
export function stripLocalePrefix(pathname: string): string {
  return pathname.replace(/^\/en(?=\/|$)/, '') || '/';
}

/** Hàm dùng cho router.push / router.replace. */
export function useLocalizePath() {
  const en = useLocale() === 'en';
  return (href: string) => localizePath(href, en);
}

type Props = ComponentProps<typeof NextLink>;

export default function LocalizedLink({ href, ...rest }: Props) {
  const en = useLocale() === 'en';
  const localized = typeof href === 'string' ? localizePath(href, en) : href;
  return <NextLink href={localized} {...rest} />;
}
