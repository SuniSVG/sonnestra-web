import type { Metadata } from 'next';
import HomeView from '@/components/HomeView';
import { getLocale } from '@/lib/i18n/server';
import { FAQ_ITEMS_EN, FAQ_ITEMS_VI } from '@/config/faq';
import { withSeo } from '@/lib/seo/meta';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo(
    {
      title: en
        ? 'SONNESTRA - AI Cinematic Video Creation for Creators & Brands'
        : 'SONNESTRA - Tạo Video AI Chuẩn Điện Ảnh cho Nhà Sáng Tạo & Thương Hiệu',
      description: en
        ? 'Turn text prompts and reference images into cinematic AI videos. Pay per credit, with automatic bank-transfer top-ups and no monthly fee.'
        : 'Biến mô tả và ảnh tham chiếu thành video AI chuẩn điện ảnh. Tính phí theo credit, nạp qua chuyển khoản tự động, không phí duy trì.',
    },
    '/',
    en
  );
}

export default async function HomePage() {
  const en = (await getLocale()) === 'en';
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
