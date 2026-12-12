import type { Metadata } from 'next';
import HomeView from '@/components/HomeView';
import { getLocale } from '@/lib/i18n/server';
import { FAQ_ITEMS_EN, FAQ_ITEMS_VI } from '@/config/faq';
import { pageSeo } from '@/lib/seo/pages';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('home', await getLocale());
}

export default async function HomePage() {
  const en = (await getLocale()) !== 'vi';
  const faq = en ? FAQ_ITEMS_EN : FAQ_ITEMS_VI;
  // Dữ liệu có cấu trúc FAQPage: chỉ nội dung hiển thị thật trên trang, không thêm câu hỏi ẩn.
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
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <HomeView />
    </>
  );
}
