import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import Link from '@/components/i18n/LocalizedLink';
import type { KeywordPage } from '@/config/seo-keywords';

/**
 * Khung dùng chung cho trang đích từ khóa (tạo video AI miễn phí, text to video, image to video).
 * Nội dung lấy từ config/seo-keywords.ts, nên mỗi trang chỉ là một route mỏng.
 */
export default function KeywordLanding({ page, en, origin }: { page: KeywordPage; en: boolean; origin: string }) {
  const l = <T,>(v: { vi: T; en: T }): T => (en ? v.en : v.vi);
  const sections = l(page.sections);
  const faq = l(page.faq);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
        <Breadcrumbs items={[{ label: l({ vi: 'Tạo video AI', en: 'AI video' }), path: page.path }]} origin={origin} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

        <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">{l(page.h1)}</h1>
        <p className="mt-4 text-base leading-relaxed text-[#CBD5E1]">{l(page.lead)}</p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/create/free" className="btn-primary justify-center">
            {l(page.ctaPrimary)}
          </Link>
          <Link href="/pricing" className="btn-secondary justify-center">
            {l(page.ctaSecondary)}
          </Link>
        </div>

        {sections.map((section) => (
          <section key={section.title} className="mt-12">
            <h2 className="text-xl font-semibold text-[#F8FAFC]">{section.title}</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#CBD5E1]">
              {section.body.map((line) => (
                <li key={line} className="flex gap-3">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF9F1C]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="mt-12">
          <h2 className="text-xl font-semibold text-[#F8FAFC]">{en ? 'Frequently asked questions' : 'Câu hỏi thường gặp'}</h2>
          <div className="mt-4 space-y-4">
            {faq.map((item) => (
              <div key={item.q} className="rounded-2xl border border-[#1E293B] bg-[#0F172A] p-5">
                <h3 className="text-base font-semibold text-[#F8FAFC]">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="mt-12 text-sm text-[#94A3B8]">
          {en
            ? 'SONNESTRA is an AI video creation platform developed by a Vietnamese team, for creators and businesses. Read our '
            : 'SONNESTRA là nền tảng tạo video AI do đội ngũ người Việt phát triển, dành cho nhà sáng tạo và doanh nghiệp. Xem thêm '}
          <Link href="/ai-disclosure" className="text-[#FF9F1C] hover:underline">
            {en ? 'AI content disclosure' : 'minh bạch nội dung do AI tạo'}
          </Link>
          {en ? ' and ' : ' và '}
          <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">
            {en ? 'content standards' : 'tiêu chuẩn nội dung'}
          </Link>
          .
        </p>
      </main>
      <Footer />
    </div>
  );
}
