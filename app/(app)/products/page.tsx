import React, { type CSSProperties } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  videoCreditCost,
  VIDEO_DURATIONS,
  type VideoDuration,
  imageCreditCost,
  promptCreditCost,
  scriptCreditCost,
  type VideoService,
} from '@/config/pricing';
import { SONNESTRA_PRESETS } from '@/config/presets';
import {
  Film,
  Image as ImageIcon,
  Wand2,
  Layers,
  Cpu,
  Sparkles,
  ArrowRight,
  Check,
  Zap,
  Monitor,
  Flame,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';

type Duration = VideoDuration;
const DURATIONS: Duration[] = [...VIDEO_DURATIONS];

const VIDEO_ENGINES: Array<{
  service: VideoService;
  name: string;
  letter: string;
  accent: string;
  resolution: string;
  tagline: string;
  bestFor: string;
  points: string[];
}> = [
  {
    service: 'pika',
    name: 'Pika H3 Flex',
    letter: 'P',
    accent: '#3B82F6',
    resolution: '720p',
    tagline: 'Chuyển động nhanh, phù hợp video quảng cáo ngắn.',
    bestFor: 'Quảng cáo, TikTok, Reels',
    points: ['Xuất 768p cố định', 'Tính credit như mức 720p', 'Chọn tỷ lệ 9:16, 16:9 hoặc 1:1'],
  },
  {
    service: 'ltx',
    name: 'LTX 2.3',
    letter: 'L',
    accent: '#8B5CF6',
    resolution: '720p+',
    tagline: 'Xuất khoảng 1 megapixel, phù hợp để thử nhiều ý tưởng.',
    bestFor: 'Thử nghiệm nhanh, nội dung hằng ngày',
    points: ['Xuất khoảng 1 megapixel', 'Tính credit như mức 720p', 'Phù hợp khi cần nhiều bản nháp'],
  },
  {
    service: 'wan',
    name: 'Wan 2.2 + FLUX',
    letter: 'W',
    accent: '#34D399',
    resolution: '720p / 1080p',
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
  { name: 'FLUX 3 Klein', accent: '#FF9F1C', tagline: 'Mô hình mặc định, tạo ảnh từ chữ.', bestFor: 'Khung hình đầu cho video' },
  { name: 'Qwen-Image 2.1', accent: '#F472B6', tagline: 'Chọn thủ công khi cần một phong cách khác.', bestFor: 'Thử phong cách ảnh khác' },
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

      <main className="flex-1 relative overflow-hidden">
        {/* Nền aurora + dải phim trang trí */}
        <div className="aurora-bg absolute inset-0 pointer-events-none" aria-hidden />
        <div className="film-strip left" aria-hidden />
        <div className="film-strip right" aria-hidden />

        {/* ===== SẢN PHẨM NỔI BẬT: DESKTOP APP ===== */}
        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 animate-fade-up" aria-labelledby="desktop-app-title">
          <article className="relative overflow-hidden rounded-3xl border border-[#60A5FA]/30 bg-gradient-to-br from-[#1E3A8A]/40 via-[#0F172A]/95 to-[#0B1220] p-6 sm:p-8 shadow-2xl shadow-black/40">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#60A5FA]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#93C5FD]">
                    <Monitor className="w-3.5 h-3.5" aria-hidden /> Sản phẩm mới
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBBF24]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FBBF24]">
                    Dành cho chuyên nghiệp
                  </span>
                </div>

                <h2 id="desktop-app-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
                  Sonnestra Desktop App
                </h2>
                <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                  Ứng dụng máy tính cho các tác vụ sản xuất hàng loạt, tự động hóa và tích hợp hệ thống, bao gồm node n8n.
                  Ứng dụng này không dành cho nhu cầu tạo video cá nhân thông thường.
                </p>

                <ul className="space-y-2 text-sm text-[#CBD5E1]">
                  <li className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 w-4 h-4 shrink-0 text-[#34D399]" aria-hidden />
                    Chỉ dùng API chính thức của Sonnestra. Các công cụ kết nối không chính thức không được hỗ trợ.
                  </li>
                  <li className="flex items-start gap-2">
                    <KeyRound className="mt-0.5 w-4 h-4 shrink-0 text-[#FBBF24]" aria-hidden />
                    Cần API key cấp từ tài khoản của bạn. Không chia sẻ key cho người khác và thu hồi ngay nếu key bị lộ.
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                {/* Route handler, dùng thẻ a thường để trình duyệt chuyển hướng tới Google Drive */}
                <a href="/download/desktop" className="btn-primary justify-center">
                  <Monitor className="w-4 h-4" /> Tải Desktop App
                </a>
                <Link href="/settings#api" className="btn-secondary justify-center">
                  <KeyRound className="w-4 h-4" /> Lấy API key
                </Link>
                <Link href="/contact" className="btn-secondary justify-center">
                  Liên hệ tư vấn <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </article>
        </section>

        {/* ===== HERO ===== */}
        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10 text-center animate-fade-up">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F8FAFC] bg-[#121B2E]/80 backdrop-blur border border-[#8B5CF6]/30 px-3.5 py-1.5 rounded-full shadow-lg">
            <Zap className="w-3.5 h-3.5 text-[#FF9F1C] fill-[#FF9F1C]" />
            Đa dạng công cụ AI mạnh mẽ
          </span>
          <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Chọn đúng <span className="gradient-text-hero">động cơ</span> cho từng ý tưởng
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-[#94A3B8] text-base sm:text-lg leading-relaxed">
            Mỗi động cơ có thế mạnh riêng. Bảng dưới đây cho biết mức credit để bạn ước tính trước khi tạo.
          </p>
        </section>

        {/* ===== ĐỘNG CƠ VIDEO ===== */}
        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <SectionHeader icon={Film} title="Tạo video" subtitle="Giá ước tính cho video 720p. Pika và LTX luôn tính như 720p." />

          <div className="grid md:grid-cols-3 gap-6">
            {VIDEO_ENGINES.map((engine) => (
              <article
                key={engine.service}
                className="engine-card p-6 flex flex-col"
                style={
                  {
                    ['--accent' as string]: engine.accent,
                    background: `linear-gradient(160deg, ${engine.accent}55 0%, rgba(15,23,42,0.94) 52%, ${engine.accent}22 100%)`,
                  } as CSSProperties
                }
              >

                <div className="relative flex items-start justify-between gap-3">
                  <div className="engine-icon">{engine.letter}</div>
                  <span className="chip-res">
                    <Monitor className="w-3.5 h-3.5" />
                    {engine.resolution}
                  </span>
                </div>

                <div className="relative mt-5">
                  <h3 className="text-xl font-bold text-[#F8FAFC]">{engine.name}</h3>
                  <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed min-h-[44px]">{engine.tagline}</p>
                </div>

                <div
                  className="relative mt-4 inline-flex items-center gap-1.5 self-start text-xs font-semibold px-3 py-1.5 rounded-full"
                  style={{ color: '#FBBF24', background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)' }}
                >
                  <Flame className="w-3.5 h-3.5" />
                  Phù hợp: {engine.bestFor}
                </div>

                <ul className="relative mt-5 space-y-3 text-sm">
                  {engine.points.map((p) => (
                    <li key={p} className="flex gap-2.5">
                      <span
                        className="shrink-0 mt-0.5 w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ background: `${engine.accent}26`, color: engine.accent }}
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </span>
                      <span className="text-[#CBD5E1] leading-snug">{p}</span>
                    </li>
                  ))}
                </ul>

                <div className="relative mt-auto pt-6">
                  <div className="grid grid-cols-3 gap-2.5">
                    {DURATIONS.map((d) => (
                      <div key={d} className="credit-tile">
                        <div className="text-[11px] text-[#94A3B8] font-medium">{d}</div>
                        <div className="credit-num mt-0.5">{videoPrice(engine.service, d)}</div>
                        <div className="text-[10px] text-[#64748B] mt-0.5">credit</div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ===== ẢNH & CÔNG CỤ HỖ TRỢ ===== */}
        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <SectionHeader icon={ImageIcon} title="Tạo ảnh" subtitle={`Mỗi ảnh tốn ${imageCost} credit, không phụ thuộc mô hình.`} />
          <div className="grid md:grid-cols-2 gap-5">
            {IMAGE_MODELS.map((m) => (
              <div
                key={m.name}
                className="glass-card p-5 flex items-start gap-4"
                style={{ ['--accent' as string]: m.accent } as CSSProperties}
              >
                <div className="icon-glow w-12 h-12 shrink-0" style={{ color: m.accent, ['--glow' as string]: `${m.accent}88` }}>
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-[#F8FAFC]">{m.name}</div>
                  <p className="text-sm text-[#94A3B8] mt-1">{m.tagline}</p>
                  <p className="text-xs mt-2 font-semibold" style={{ color: m.accent }}>
                    {m.bestFor}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14">
            <SectionHeader icon={Wand2} title="Công cụ hỗ trợ" subtitle="Giúp chuẩn bị nội dung trước khi tạo video." />
            <div className="grid md:grid-cols-2 gap-5">
              <div className="glass-card p-5 flex items-start gap-4">
                <div className="icon-glow w-12 h-12 shrink-0 text-[#C4B5FD]" style={{ ['--glow' as string]: '#8B5CF688' }}>
                  <Wand2 className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-bold text-[#F8FAFC]">Nâng cấp prompt</div>
                    <span className="text-sm font-extrabold gradient-text-hero tabular-nums">{promptCost} credit</span>
                  </div>
                  <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
                    Biến mô tả ngắn thành prompt chi tiết hơn cho video hoặc ảnh.
                  </p>
                </div>
              </div>
              <div className="glass-card p-5 flex items-start gap-4">
                <div className="icon-glow w-12 h-12 shrink-0 text-[#67E8F9]" style={{ ['--glow' as string]: '#22D3EE88' }}>
                  <Layers className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-bold text-[#F8FAFC]">Kịch bản nhiều phần</div>
                    <span className="text-sm font-extrabold gradient-text-hero tabular-nums">{scriptCost} credit</span>
                  </div>
                  <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
                    Chia nội dung thành nhiều phần, chỉ nhận văn bản. Có thể chọn số phần và thời lượng mỗi phần.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== MẪU CÓ SẴN ===== */}
        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <SectionHeader icon={Cpu} title="Mẫu có sẵn" subtitle="Chọn mẫu để điền sẵn kiểu chuyển động và tỷ lệ khung hình." />
          <div className="grid md:grid-cols-3 gap-5">
            {SONNESTRA_PRESETS.map((preset) => (
              <Link
                key={preset.id}
                href={`/create?ratio=${encodeURIComponent(preset.defaultRatio)}`}
                className="glass-card p-5 group flex flex-col hover:border-[#8B5CF6]/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#C4B5FD] font-bold bg-[#8B5CF6]/10 border border-[#8B5CF6]/25 px-2 py-0.5 rounded-full">
                    {preset.defaultDuration} · {preset.defaultRatio}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#FF9F1C] group-hover:translate-x-1 transition-all" />
                </div>
                <div className="font-bold text-[#F8FAFC] mt-4">{preset.label}</div>
                <p className="text-sm text-[#94A3B8] mt-2 leading-relaxed flex-1">{preset.description}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24">
          <div className="relative overflow-hidden rounded-3xl border border-[#8B5CF6]/30 bg-[#1E1B4B]/70 p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left shadow-2xl">
            <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-[#8B5CF6]/25 blur-[90px] pointer-events-none" aria-hidden />
            <div className="relative">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Sẵn sàng tạo video đầu tiên?</h2>
              <p className="text-sm text-[#94A3B8] mt-2">
                Đăng nhập, chọn động cơ và bắt đầu. Bảng giá chi tiết có ở trang Bảng giá.
              </p>
            </div>
            <div className="relative flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold bg-[#0F172A]/70 border border-[#334155] hover:border-[#8B5CF6]/60 transition-colors"
              >
                Xem bảng giá
              </Link>
              <Link href="/create" className="btn-glow inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold">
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
    <div className="flex items-center gap-4 mb-7">
      <div className="icon-glow w-12 h-12 shrink-0 text-[#FF9F1C]" style={{ ['--glow' as string]: 'rgba(255,159,28,0.6)' }}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#F8FAFC]">{title}</h2>
        <p className="text-sm text-[#94A3B8] mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}
