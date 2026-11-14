'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { breadcrumbJsonLd, type Crumb } from '@/lib/seo/breadcrumb';

/**
 * Breadcrumb hiển thị cho người đọc. Khi truyền origin (lấy ở server), kèm BreadcrumbList JSON-LD.
 * Component này không đọc env nên an toàn để dùng trong client.
 */
export default function Breadcrumbs({ items, origin }: { items: Crumb[]; origin?: string }) {
  const en = useLocale() === 'en';
  const trail: Crumb[] = [{ label: en ? 'Home' : 'Trang chủ', path: '/' }, ...items];

  return (
    <>
      {origin && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(origin, en, items)) }}
        />
      )}
      <nav aria-label={en ? 'Breadcrumb' : 'Đường dẫn trang'} className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 text-xs text-[#94A3B8]">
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
