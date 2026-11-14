'use client';

import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useT } from '@/components/i18n/LocaleProvider';
import Breadcrumbs from '@/components/seo/Breadcrumbs';

export interface LegalTocItem {
  id: string;
  title: string;
}

/** Khung chung cho các trang chính sách và bảo mật: tiêu đề, mục lục và nội dung. */
export function LegalLayout({
  badge,
  title,
  path,
  origin,
  updated,
  intro,
  toc,
  children,
}: {
  badge: string;
  title: string;
  /** Đường dẫn gốc của trang, dùng cho breadcrumb */
  path: string;
  /** Địa chỉ gốc của site (lấy ở server) */
  origin: string;
  updated: string;
  intro: React.ReactNode;
  toc: LegalTocItem[];
  children: React.ReactNode;
}) {
  const t = useT();

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <Breadcrumbs items={[{ label: title, path }]} origin={origin} />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full">
        <header className="max-w-3xl space-y-3">
          <span className="inline-block text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {badge}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">{title}</h1>
          <p className="text-xs text-[#94A3B8]">{t('legal.updated', { updated })}</p>
          <div className="text-sm leading-relaxed text-[#94A3B8] pt-2">{intro}</div>
        </header>

        <div className="grid lg:grid-cols-[220px_1fr] gap-8 items-start mt-10">
          <nav
            aria-label={t('legal.toc')}
            className="lg:sticky lg:top-24 bg-[#121B2E]/60 border border-[#26324D] rounded-2xl p-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1] mb-3 hidden lg:block">
              {t('legal.toc')}
            </p>
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1 text-xs">
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="inline-block rounded-lg px-2.5 py-1.5 lg:px-2 text-[#94A3B8] border border-[#26324D] lg:border-transparent hover:text-[#FF9F1C] hover:border-[#FF9F1C]/40 transition-colors"
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-6 min-w-0">{children}</div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

/** Một mục của văn bản pháp lý. Mỗi mục có id để mục lục liên kết tới. */
export function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-[#94A3B8]"
    >
      <h2 className="text-lg font-bold text-[#F8FAFC]">{title}</h2>
      {children}
    </section>
  );
}

/** Ghi chú cho chủ sở hữu: thông tin pháp lý cần điền trước khi công bố. */
export function OwnerNote({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <p className="text-xs italic text-[#64748B] border-l-2 border-[#FF9F1C]/40 pl-3">
      {t('legal.ownerNote')}
      {children}]
    </p>
  );
}

/** Bảng dữ liệu, tự cuộn ngang trên điện thoại. */
export function LegalTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#26324D]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#0B1220]/70 text-[#CBD5E1]">
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col" className="px-3 py-2.5 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#26324D]">
          {rows.map((row, i) => (
            <tr key={i} className="align-top">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2.5 min-w-[140px]">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Danh sách gạch đầu dòng dùng chung trong các mục pháp lý. */
export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc pl-5 space-y-1.5 marker:text-[#FF9F1C]">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
