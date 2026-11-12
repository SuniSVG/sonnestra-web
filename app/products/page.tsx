import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  videoCreditCost,
  imageCreditCost,
  promptCreditCost,
  scriptCreditCost,
  type VideoService,
} from '@/config/pricing';
import { SONNESTRA_PRESETS } from '@/config/presets';
import { Film, Image as ImageIcon, Wand2, Layers, Cpu, Sparkles, ArrowRight, Check } from 'lucide-react';

type Duration = '5s' | '10s' | '15s';
const DURATIONS: Duration[] = ['5s', '10s', '15s'];

const VIDEO_ENGINES: Array<{
  service: VideoService;
  name: string;
  tagline: string;
  bestFor: string;
  points: string[];
}> = [
  {
    service: 'pika',
    name: 'Pika H3 Flex',
    tagline: 'Chuyển động nhanh, phù hợp video quảng cáo ngắn.',
    bestFor: 'Quảng cáo, TikTok, Reels',
    points: ['Xuất 768p cố định', 'Tính credit như mức 720p', 'Chọn tỷ lệ 9:16, 16:9 hoặc 1:1'],
  },
  {
    service: 'ltx',
    name: 'LTX 2.3',
    tagline: 'Xuất khoảng 1 megapixel, phù hợp để thử nhiều ý tưởng.',
    bestFor: 'Thử nghiệm nhanh, nội dung hằng ngày',
    points: ['Xuất khoảng 1 megapixel', 'Tính credit như mức 720p', 'Phù hợp khi cần nhiều bản nháp'],
  },
  {
    service: 'wan',
    name: 'Wan 2.2 + FLUX',
    tagline: 'Chọn 720p hoặc 1080p, nối nhiều đoạn cho video dài hơn.',
    bestFor: 'Kịch bản kể chuyện 10–15 giây, cận cảnh sản phẩm',
    points: [
      'Chọn độ phân giải 720p hoặc 1080p',
      'Video 10–15 giây được nối từ nhiều đoạn 5 giây',
      'Có ảnh tham chiếu làm khung đầu, hoặc tự tạo ảnh bằng FLUX',
    ],
  },
];

const IMAGE_MODELS = [
  { name: 'FLUX 3 Klein', tagline: 'Mô hình mặc định, tạo ảnh từ chữ.', bestFor: 'Khung hình đầu cho video' },
  { name: 'Qwen-Image 2.1', tagline: 'Chọn thủ công khi cần một phong cách khác.', bestFor: 'Thử phong cách ảnh khác' },
];

export const metadata = {
  title: 'Sản phẩm - SONNESTRA',
  description: 'Các động cơ tạo video, tạo ảnh và công cụ hỗ trợ của SONNESTRA kèm mức credit.',
};

export default function ProductsPage() {
  const videoPrice = (service: VideoService, d: Duration) => videoCreditCost(service, d, '720p');
  const imageCost = imageCreditCost();
  const promptCost = promptCreditCost();
  const scriptCost = scriptCreditCost();

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 bg-dots">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10 text-center animate-fade-up">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF9F1C] bg-[#FF9F1C]/10 border border-[#FF9F1C]/20 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> Hệ sinh thái sản phẩm
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-bold tracking-tight">
            Chọn đúng <span className="gradient-text">động cơ</span> cho từng ý tưởng
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-[#94A3B8] leading-relaxed">
            Mỗi động cơ có thế mạnh riêng. Bảng dưới đây cho biết mức credit để bạn ước tính trước khi tạo.
          </p>
        </section>

        {/* Động cơ video */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <SectionHeader icon={Film} title="Tạo video" subtitle="Giá ước tính cho video 720p. Pika và LTX luôn tính như 720p." />
          <div className="grid md:grid-cols-3 gap-5">
            {VIDEO_ENGINES.map((engine) => (
              <article key={engine.service} className="glass rounded-3xl p-6 flex flex-col">
                <h3 className="text-xl font-bold">{engine.name}</h3>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed">{engine.tagline}</p>
                <p className="text-xs text-[#FF9F1C] mt-3 font-semibold">Phù hợp: {engine.bestFor}</p>

                <ul className="mt-5 space-y-2.5 text-sm">
                  {engine.points.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <Check className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                      <span className="text-[#CBD5E1]">{p}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-6">
                  <div className="grid grid-cols-3 gap-2">
                    {DURATIONS.map((d) => (
                      <div key={d} className="rounded-xl bg-[#0B1220]/70 border border-[#26324D] p-2.5 text-center">
                        <div className="text-[11px] text-[#94A3B8]">{d}</div>
                        <div className="text-base font-bold text-[#FF9F1C] tabular-nums">{videoPrice(engine.service, d)}</div>
                        <div className="text-[10px] text-[#64748B]">credit</div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Ảnh và công cụ hỗ trợ */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <SectionHeader icon={ImageIcon} title="Tạo ảnh" subtitle={`Mỗi ảnh tốn ${imageCost} credit, không phụ thuộc mô hình.`} />
          <div className="grid md:grid-cols-2 gap-5">
            {IMAGE_MODELS.map((m) => (
              <div key={m.name} className="glass rounded-2xl p-5 flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#121B2E] border border-[#26324D] text-[#FF9F1C] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-semibold">{m.name}</div>
                  <p className="text-sm text-[#94A3B8] mt-1">{m.tagline}</p>
                  <p className="text-xs text-[#64748B] mt-2">{m.bestFor}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <SectionHeader icon={Wand2} title="Công cụ hỗ trợ" subtitle="Giúp chuẩn bị nội dung trước khi tạo video." />
            <div className="grid md:grid-cols-2 gap-5">
              <div className="glass rounded-2xl p-5 flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#121B2E] border border-[#26324D] text-[#FF9F1C] flex items-center justify-center shrink-0">
                  <Wand2 className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold">Nâng cấp prompt</div>
                    <span className="text-sm font-bold text-[#FF9F1C] tabular-nums">{promptCost} credit</span>
                  </div>
                  <p className="text-sm text-[#94A3B8] mt-1">Biến mô tả ngắn thành prompt chi tiết hơn cho video hoặc ảnh.</p>
                </div>
              </div>
              <div className="glass rounded-2xl p-5 flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#121B2E] border border-[#26324D] text-[#FF9F1C] flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold">Kịch bản nhiều phần</div>
                    <span className="text-sm font-bold text-[#FF9F1C] tabular-nums">{scriptCost} credit</span>
                  </div>
                  <p className="text-sm text-[#94A3B8] mt-1">Chia nội dung thành nhiều phần, chỉ nhận văn bản. Có thể chọn số phần và thời lượng mỗi phần.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mẫu có sẵn */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <SectionHeader icon={Cpu} title="Mẫu có sẵn" subtitle="Chọn mẫu để điền sẵn kiểu chuyển động và tỷ lệ khung hình." />
          <div className="grid md:grid-cols-3 gap-5">
            {SONNESTRA_PRESETS.map((preset) => (
              <Link
                key={preset.id}
                href={`/create?ratio=${encodeURIComponent(preset.defaultRatio)}`}
                className="glass rounded-2xl p-5 hover:border-[#FF9F1C]/50 transition-colors group flex flex-col"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-semibold">
                    {preset.defaultDuration} · {preset.defaultRatio}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#FF9F1C] group-hover:translate-x-0.5 transition-all" />
                </div>
                <div className="font-semibold mt-3">{preset.label}</div>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed flex-1">{preset.description}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="glass rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
            <div>
              <h2 className="text-2xl font-bold">Sẵn sàng tạo video đầu tiên?</h2>
              <p className="text-sm text-[#94A3B8] mt-2">Đăng nhập, chọn động cơ và bắt đầu. Bảng giá chi tiết có ở trang Bảng giá.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link href="/pricing" className="btn-secondary">Xem bảng giá</Link>
              <Link href="/create" className="btn-primary">
                <Sparkles className="w-4 h-4" /> Tạo video ngay
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-6">
      <div className="w-10 h-10 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-[#94A3B8] mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}
