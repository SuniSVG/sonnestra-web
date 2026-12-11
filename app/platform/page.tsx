import type { Metadata } from 'next';
import { Film, Sparkles, Camera, Mic, Languages, MessageSquare, Code2, ArrowRight } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { siteOrigin } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: `Platform - ${BRAND.name}`,
  description:
    'SONNESTRA Platform: tạo video AI chuẩn điện ảnh, ảnh và nhân vật, quảng cáo ngắn, lồng tiếng, dịch phụ đề và API cho nhà phát triển.',
};

const FEATURES = [
  {
    icon: Film,
    title: 'Tạo video AI',
    desc: 'Biến mô tả và ảnh tham chiếu thành video ngắn chuẩn điện ảnh.',
    path: '/create',
  },
  {
    icon: Camera,
    title: 'Ảnh & nhân vật',
    desc: 'Tạo ảnh, lookbook và bộ nhân vật nhất quán cho thương hiệu.',
    path: '/image',
  },
  {
    icon: Sparkles,
    title: 'Quảng cáo ngắn',
    desc: 'Lên kịch bản theo shot và timeline cho video quảng cáo thương mại điện tử.',
    path: '/minimal-ads',
  },
  {
    icon: Mic,
    title: 'Lồng tiếng',
    desc: 'Tạo giọng nói tiếng Việt tự nhiên cho video và nội dung ngắn.',
    path: '/voice',
  },
  {
    icon: Languages,
    title: 'Dịch & phụ đề',
    desc: 'Dịch và gắn phụ đề cho video, sẵn sàng đăng đa ngôn ngữ.',
    path: '/translate',
  },
  {
    icon: MessageSquare,
    title: 'Mô phỏng hội thoại',
    desc: 'Dựng đoạn chat mô phỏng để làm nội dung kể chuyện và quảng cáo.',
    path: '/simulate/zalo',
  },
];

export default function PlatformPage() {
  const base = siteOrigin();

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <header className="border-b border-[#26324D]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href={base} className="flex items-center gap-2 font-bold tracking-wide">
            <span className="w-8 h-8 rounded-lg bg-[#1A2540] text-[#FF9F1C] flex items-center justify-center">
              <Film className="w-4 h-4" />
            </span>
            <span>{BRAND.name}</span>
          </a>
          <nav className="flex items-center gap-5 text-sm text-[#94A3B8]">
            <a href={`${base}/pricing`} className="hover:text-[#F8FAFC] transition-colors">
              Bảng giá
            </a>
            <a href={base} className="hover:text-[#F8FAFC] transition-colors">
              Ứng dụng
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 pt-20 pb-16 text-center">
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#FF9F1C] border border-[#26324D] bg-[#121B2E] rounded-full px-3 py-1">
            Platform
          </span>
          <h1 className="mt-6 text-4xl md:text-5xl font-extrabold leading-tight">
            Một nền tảng cho toàn bộ quy trình sáng tạo video AI
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-[#94A3B8] text-base md:text-lg">{BRAND.tagline}.</p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={base}
              className="inline-flex items-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-6 py-3 rounded-full font-bold text-sm transition-colors"
            >
              Bắt đầu tạo video
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href={`${base}/pricing`}
              className="inline-flex items-center gap-2 border border-[#26324D] hover:border-[#FF9F1C] px-6 py-3 rounded-full font-semibold text-sm transition-colors"
            >
              Xem bảng giá
            </a>
          </div>
          <p className="mt-4 text-xs text-[#94A3B8]">Tính phí theo credit, nạp qua chuyển khoản, không phí duy trì.</p>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-16">
          <h2 className="text-2xl font-bold text-center mb-8">Các công cụ trên nền tảng</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc, path }) => (
              <a
                key={title}
                href={`${base}${path}`}
                className="group bg-[#121B2E] border border-[#26324D] hover:border-[#FF9F1C] rounded-2xl p-6 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#1A2540] text-[#FF9F1C] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-bold text-lg">{title}</h3>
                <p className="mt-2 text-sm text-[#94A3B8]">{desc}</p>
              </a>
            ))}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-20">
          <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-[#1A2540] text-[#FF9F1C] flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Dành cho nhà phát triển</h2>
                <p className="mt-2 text-sm text-[#94A3B8] max-w-xl">
                  Tích hợp SONNESTRA vào hệ thống của bạn qua API v1 với khóa truy cập riêng. Tạo khóa trong phần cài đặt tài khoản.
                </p>
              </div>
            </div>
            <a
              href={`${base}/settings`}
              className="inline-flex items-center justify-center gap-2 shrink-0 border border-[#26324D] hover:border-[#FF9F1C] px-5 py-2.5 rounded-full font-semibold text-sm transition-colors"
            >
              Quản lý khóa API
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#26324D]">
        <div className="max-w-6xl mx-auto px-4 py-8 text-xs text-[#94A3B8] flex flex-col md:flex-row md:justify-between gap-3">
          <div>
            <p className="font-semibold text-[#F8FAFC]">{BRAND.companyName}</p>
            <p>{BRAND.address}</p>
          </div>
          <div className="flex flex-col md:items-end gap-1">
            <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-[#F8FAFC]">
              {BRAND.supportEmail}
            </a>
            <div className="flex gap-4">
              <a href={`${base}/terms`} className="hover:text-[#F8FAFC]">
                Điều khoản
              </a>
              <a href={`${base}/privacy`} className="hover:text-[#F8FAFC]">
                Quyền riêng tư
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
