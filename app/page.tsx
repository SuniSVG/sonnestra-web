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
        ? 'Free AI Video Generator & AI Video Maker | SONNESTRA'
        : 'Tạo Video AI Miễn Phí Chuẩn Điện Ảnh | SONNESTRA',
      description: en
        ? 'Free AI video generator: create cinematic AI videos from text or images, 9:16 for TikTok, Reels and Shorts. 2 free videos a day after sign-up, pay per credit, no monthly fee.'
        : 'Tạo video AI miễn phí từ chữ hoặc ảnh, chuẩn điện ảnh, tỷ lệ 9:16 cho TikTok, Reels và Shorts. Đăng ký nhận 2 video miễn phí mỗi ngày, trả theo credit, không phí duy trì.',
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
