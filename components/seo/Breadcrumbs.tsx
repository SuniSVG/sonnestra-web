'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { breadcrumbJsonLd, HOME_LABEL, type Crumb } from '@/lib/seo/breadcrumb';
import type { Locale } from '@/lib/i18n/config';

const NAV_LABEL: Record<Locale, string> = { vi: 'Đường dẫn trang', en: 'Breadcrumb', zh: '面包屑导航' };

/**
 * Breadcrumb hiển thị cho người đọc. Khi truyền origin (lấy ở server), kèm BreadcrumbList JSON-LD.
 * Component này không đọc env nên an toàn để dùng trong client.
 */
export default function Breadcrumbs({ items, origin }: { items: Crumb[]; origin?: string }) {
  const locale = useLocale();
  const trail: Crumb[] = [{ label: HOME_LABEL[locale], path: '/' }, ...items];

  return (
    <>
      {origin && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(origin, locale, items)) }}
        />
      )}
      <nav aria-label={NAV_LABEL[locale]} className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 text-xs text-[#94A3B8]">
        <ol className="flex flex-wrap items-center gap-1.5">
          {trail.map((c, i) => {
            const last = i === trail.length - 1;
            return (
              <li key={c.path} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true" className="text-[#475569]">/</span>}
                {last ? (
                  <span aria-current="page" className="text-[#CBD5E1]">{c.label}</span>
                ) : (
                  <Link href={c.path} className="hover:text-[#FF9F1C] transition-colors">{c.label}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
