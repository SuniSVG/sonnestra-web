'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SampleGallery from '@/components/SampleGallery';
import FaqSection from '@/components/FaqSection';
import { HERO_DEMO_VIDEO, HERO_DEMO_VIDEO_VERTICAL, HERO_POSTER } from '@/config/hero';
import { HOME_STATS, USE_CASES_LINE } from '@/config/stats';
import { CREDIT_PACKS, formatVnd } from '@/config/pricing';
import {
  Sparkles,
  ArrowRight,
  Play,
  Layers,
  Zap,
  ShoppingBag,
  Smartphone,
  Flame,
  Briefcase,
  CheckCircle2,
  ShieldCheck,
  Rocket,
  Gem,
  LayoutGrid,
  CloudUpload,
  Wand2,
  ChevronRight,
} from 'lucide-react';

const FEATURE_HIGHLIGHTS = [
  {
    icon: Rocket,
    title: 'Tạo video siêu nhanh',
    desc: 'Chỉ mất vài giây để tạo video chất lượng cao',
    color: '#22D3EE',
  },
  {
    icon: Gem,
    title: 'Chất lượng vượt trội',
    desc: 'Hỗ trợ 1080P, 2K, 4K với công nghệ AI tiên tiến',
    color: '#A78BFA',
  },
  {
    icon: LayoutGrid,
    title: 'Đa dạng phong cách',
    desc: 'Anime, 3D, VFX, thực tế... phù hợp mọi nhu cầu',
    color: '#60A5FA',
  },
  {
    icon: CloudUpload,
    title: 'Không cần kỹ năng',
    desc: 'Chỉ cần mô tả ý tưởng, AI sẽ làm phần còn lại',
    color: '#34D399',
  },
  {
    icon: ShieldCheck,
    title: 'An toàn & Bảo mật',
    desc: 'Dữ liệu của bạn luôn được bảo vệ',
    color: '#F472B6',
  },
];

/** Ba bước tạo video (ảnh minh họa cắt từ thiết kế gốc) */
const HOW_STEPS = [
  {
    n: '01',
    title: 'Nhập ý tưởng kịch bản',
    desc: 'Mô tả bối cảnh, chủ thể, góc máy và hành động bằng tiếng Việt tự nhiên. Tùy chọn tải lên tối đa 3 ảnh sản phẩm để AI giữ đúng nhận diện mẫu.',
    img: '/images/how/step-1.webp',
    badge: 'bg-[#8B5CF6]',
    glow: '#8B5CF6',
  },
  {
    n: '02',
    title: 'Chọn thời lượng và tỉ lệ',
    desc: 'Tùy chọn thời lượng 5 giây hoặc 10 giây. Lựa chọn khung hình chuẩn: 9:16 (TikTok/Reels), 16:9 (YouTube) hoặc 1:1 (vuông) cùng độ phân giải tiêu chuẩn hoặc Full HD.',
    img: '/images/how/step-2.webp',
    badge: 'bg-[#3B82F6]',
    glow: '#3B82F6',
  },
  {
    n: '03',
    title: 'Nhận video trong 60 giây',
    desc: 'Cụm máy chủ GPU tiên tiến sẽ xử lý video của bạn chỉ trong khoảng 60 giây, hỗ trợ MP4 độ nét cao qua liên kết bảo mật hoặc chỉnh sửa tạo phiên bản mới.',
    img: '/images/how/step-3.webp',
    badge: 'bg-[#22C55E]',
    glow: '#22C55E',
  },
];

/** Dải ưu điểm dưới ba bước */
const HOW_PERKS = [
  { icon: '/images/how/feat-bolt.png', title: 'Nhanh chóng', sub: 'Chỉ 60 giây' },
  { icon: '/images/how/feat-shield.png', title: 'Bảo mật', sub: 'An toàn tuyệt đối' },
  { icon: '/images/how/feat-gem.png', title: 'Chất lượng cao', sub: 'Video Full HD' },
  { icon: '/images/how/feat-heart.png', title: 'Dễ sử dụng', sub: 'Thân thiện mọi người' },
];

export default function LandingPage() {
  const [heroRatio, setHeroRatio] = useState<'16:9' | '9:16'>('16:9');

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col selection:bg-[#FF9F1C] selection:text-[#0B1220]">
      <Navbar />

      <main className="flex-1">
        {/* ========================================================= */}
        {/* 1. HERO SECTION */}
        {/* ========================================================= */}
        <section className="relative min-h-[560px] md:min-h-[680px] flex items-center pt-12 pb-20 md:pt-16 md:pb-28 overflow-hidden bg-[#050A1A]">
          {/* Ảnh nền hero: khung kính tím xanh và nhân vật đã nằm sẵn trong ảnh */}
          <img
            src="/images/hero-bg.webp"
            alt=""
            aria-hidden
            className="absolute inset-0 w-full h-full object-cover object-[70%_center] md:object-right pointer-events-none select-none"
          />
          {/* Lớp tối phía trái để chữ dễ đọc, không che nhân vật */}
          <div className="absolute inset-0 bg-[#050A1A]/70 md:bg-[#050A1A]/50 pointer-events-none" />

          {/* Glow nền phía sau khung video */}

          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 gap-12 items-center">
              {/* Cột trái: nội dung */}
              <div className="text-center lg:text-left space-y-6 lg:max-w-[560px]">
                <div className="inline-flex items-center gap-2 bg-[#121B2E]/80 backdrop-blur border border-[#8B5CF6]/30 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#F8FAFC] shadow-lg">
                  <Zap className="w-3.5 h-3.5 text-[#FF9F1C] fill-[#FF9F1C]" />
                  <span>Nền tảng Video AI thế hệ mới tại Việt Nam</span>
                  <span className="text-base leading-none" aria-hidden>🇻🇳</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                  Tạo video <span className="gradient-text-hero">AI</span> chuẩn điện ảnh
                  <br className="hidden sm:block" /> ảnh chỉ từ{' '}
                  <span className="gradient-text-hero">câu lệnh văn bản</span>
                </h1>

                <p className="text-base sm:text-lg text-[#94A3B8] max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  Biến ý tưởng thành video ngắn thu hút cho TikTok, Reels và quảng cáo bán hàng trong 60 giây — không cần máy tính cấu hình cao hay kỹ năng dựng phim.
                </p>

                {/* CTAs */}
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                  <Link
                    href="/create"
                    className="btn-glow w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full font-bold text-base"
                  >
                    <Wand2 className="w-5 h-5" />
                    <span>Tạo video ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <a
                    href="#gallery"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0F172A]/60 hover:bg-[#1A2540] backdrop-blur border border-[#334155] hover:border-[#8B5CF6]/60 text-[#F8FAFC] px-8 py-3.5 rounded-full font-semibold text-base transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Xem demo</span>
                  </a>
                </div>

                {/* Trust badges */}
                <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs text-[#94A3B8]">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                    <span>Chuyển khoản SePay kích hoạt tức thì</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                    <span>Hoàn credit tự động nếu lỗi</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                    <span>Bản quyền thương mại đầy đủ</span>
                  </span>
                </div>
              </div>

              {/* Cột phải: khung video mockup + thẻ nổi (đã thay bằng ảnh nền, giữ lại để tham khảo) */}
              <div className="relative hidden">
                {/* Ratio switcher */}
                <div className="flex justify-center mb-4">
                  <div className="bg-[#0F172A]/80 backdrop-blur p-1 rounded-full border border-[#26324D] inline-flex items-center gap-1">
                    <button
                      onClick={() => setHeroRatio('16:9')}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        heroRatio === '16:9'
                          ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      Bản Ngang (16:9)
                    </button>
                    <button
                      onClick={() => setHeroRatio('9:16')}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        heroRatio === '9:16'
                          ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      Bản Dọc (9:16 TikTok / Reels)
                    </button>
                  </div>
                </div>

                <div className="relative mx-auto max-w-[620px]">
                  {/* Thẻ nổi: Tạo nhanh */}
                  <div className="float-card hidden sm:flex absolute -top-6 -right-4 z-20 items-center gap-3 px-4 py-3 animate-float">
                    <div className="icon-glow w-9 h-9 bg-[#0EA5E9]/20" style={{ ['--glow' as string]: 'rgba(34,211,238,0.7)' }}>
                      <Zap className="w-4.5 h-4.5 text-[#22D3EE] fill-[#22D3EE]" />
                    </div>
                    <div>
                      <div className="text-[11px] text-[#94A3B8]">Tạo nhanh</div>
                      <div className="text-lg font-bold text-[#22D3EE] leading-tight">&lt; 60s</div>
                    </div>
                  </div>

                  {/* Thẻ nổi: AI thông minh */}
                  <div className="float-card hidden sm:flex absolute top-10 -left-8 z-20 items-center gap-3 px-3.5 py-3 max-w-[200px] animate-float-delayed">
                    <div className="icon-glow w-9 h-9 bg-[#8B5CF6]/20" style={{ ['--glow' as string]: 'rgba(139,92,246,0.7)' }}>
                      <Wand2 className="w-4 h-4 text-[#C4B5FD]" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#F8FAFC]">AI thông minh</div>
                      <div className="text-[11px] text-[#94A3B8] leading-snug">Biến văn bản thành video</div>
                    </div>
                  </div>

                  {/* Thẻ nổi: Siêu nhanh */}
                  <div className="float-card hidden sm:flex absolute bottom-16 -left-6 z-20 items-center gap-3 px-3.5 py-3 animate-float">
                    <div className="icon-glow w-9 h-9 bg-[#10B981]/20" style={{ ['--glow' as string]: 'rgba(52,211,153,0.7)' }}>
                      <Zap className="w-4 h-4 text-[#34D399] fill-[#34D399]" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#F8FAFC]">Siêu nhanh</div>
                      <div className="text-[11px] text-[#94A3B8]">Chỉ trong vài giây</div>
                    </div>
                  </div>

                  {/* Thẻ nổi: chọn độ phân giải */}
                  <div className="float-card hidden sm:block absolute top-1/2 -right-6 z-20 px-3 py-2.5 -translate-y-1/2 animate-float-delayed">
                    <div className="flex items-center justify-between gap-4 px-2 py-1 text-sm font-bold text-[#F8FAFC]">
                      <span>1080P</span>
                      <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                    </div>
                    <div className="px-2 py-1 text-sm text-[#64748B]">2K</div>
                    <div className="px-2 py-1 text-sm text-[#64748B] flex items-center justify-between gap-4">
                      <span>4K</span>
                      <span className="text-[10px] font-bold text-[#FBBF24] bg-[#FBBF24]/10 px-1.5 py-0.5 rounded">PRO</span>
                    </div>
                  </div>

                  {/* Khung video */}
                  <div className="neon-frame">
                    <div className="neon-inner p-2 sm:p-3">
                      <div
                        className={`relative bg-black rounded-xl overflow-hidden mx-auto transition-all duration-300 ${
                          heroRatio === '16:9' ? 'aspect-[16/9] w-full' : 'aspect-[9/16] max-w-[340px]'
                        }`}
                      >
                        {(heroRatio === '16:9' ? HERO_DEMO_VIDEO : HERO_DEMO_VIDEO_VERTICAL) ? (
                          <video
                            key={heroRatio}
                            src={(heroRatio === '16:9' ? HERO_DEMO_VIDEO : HERO_DEMO_VIDEO_VERTICAL) as string}
                            poster={HERO_POSTER}
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={HERO_POSTER}
                            alt="Nhân vật mẫu được tạo bằng SONNESTRA AI"
                            className="w-full h-full object-cover"
                          />
                        )}

                        {/* Thanh điều khiển giả lập */}
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-black/30 pointer-events-none" />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 text-[11px] text-white/80 pointer-events-none">
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span className="font-mono">0:00 / 0:15</span>
                        </div>

                        {/* Prompt badge */}
                        <div className="absolute top-3 left-3 right-3 bg-[#0B1220]/70 backdrop-blur-md px-3 py-2 rounded-lg border border-white/10 text-[11px] flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-[#FF9F1C] shrink-0" />
                          <span className="font-mono text-[#F8FAFC] truncate">
                            &ldquo;Cận cảnh giọt serum hoa cúc rơi chậm, ánh bình minh vàng óng 4K&rdquo;
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 1b. THANH SỐ LIỆU (chỉ hiện ô có số đã kiểm chứng) */}
        {/* ========================================================= */}
        <section className="relative -mt-4 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="glass-card px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
              {HOME_STATS.filter((st) => st.value).map((st) => (
                <div key={st.label}>
                  <div className="text-2xl font-extrabold text-[#F8FAFC]">{st.value}</div>
                  <div className="text-xs text-[#94A3B8] mt-1">{st.label}</div>
                </div>
              ))}
            </div>
            <p className="text-center text-xs text-[#94A3B8] mt-5">{USE_CASES_LINE}</p>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 2. CÁCH HOẠT ĐỘNG (3 BƯỚC ĐƠN GIẢN) */}
        {/* ========================================================= */}
        <section id="features" className="relative py-24 border-t border-[#1E293B] bg-[#0E1628]/60 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-14">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E9D5FF] bg-[#8B5CF6]/15 px-4 py-1.5 rounded-full border border-[#8B5CF6]/40">
                <Play className="w-3 h-3 fill-current text-[#C084FC]" />
                Chỉ 3 bước đơn giản
              </span>
              <h2 className="mt-5 text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">Cách tạo video với</h2>
              <p className="gradient-text-hero mt-1 text-5xl sm:text-6xl font-black italic tracking-tight">SONNESTRA</p>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-4">
                Từ ý tưởng đến sản phẩm video sẵn sàng đăng tải chỉ trong 3 thao tác đơn giản.
              </p>
            </div>

            <div className="flex flex-col md:flex-row items-stretch gap-6 lg:gap-4">
              {HOW_STEPS.map((step, i) => (
                <React.Fragment key={step.n}>
                  <article
                    className="relative flex-1 min-w-0 rounded-3xl border border-[#8B5CF6]/25 bg-[#141B3D]/80 backdrop-blur p-6 sm:p-7 flex flex-col"
                    style={{ boxShadow: `0 20px 60px -30px ${step.glow}` }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-11 h-11 rounded-full ${step.badge} text-white font-extrabold text-sm flex items-center justify-center shadow-lg`}
                      >
                        {step.n}
                      </span>
                      <h3 className="text-lg font-bold text-[#F8FAFC]">{step.title}</h3>
                    </div>
                    <p className="mt-4 text-sm text-[#94A3B8] leading-relaxed">{step.desc}</p>
                    <div className="mt-auto pt-6 flex items-center justify-center h-44">
                      {/* Ảnh cắt từ thiết kế gốc; mask làm mờ mép để hòa vào nền thẻ */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={step.img}
                        alt=""
                        aria-hidden
                        loading="lazy"
                        className="max-h-full w-auto max-w-full object-contain"
                        style={{
                          maskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)',
                          WebkitMaskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)',
                        }}
                      />
                    </div>
                  </article>

                  {i < HOW_STEPS.length - 1 && (
                    <div className="hidden md:flex items-center justify-center shrink-0 w-6 lg:w-8" aria-hidden>
                      <span className="w-9 h-9 rounded-full border border-[#8B5CF6]/60 bg-[#121B2E] text-[#C084FC] flex items-center justify-center">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="mt-12 rounded-2xl border border-[#8B5CF6]/25 bg-[#0B1020]/70 backdrop-blur px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-y-5">
              {HOW_PERKS.map((perk, i) => (
                <div
                  key={perk.title}
                  className={`flex items-center gap-3 px-3 sm:px-5 ${i > 0 ? 'lg:border-l lg:border-[#26324D]' : ''}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={perk.icon} alt="" aria-hidden className="w-9 h-9 object-contain shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#F8FAFC] truncate">{perk.title}</p>
                    <p className="text-xs text-[#94A3B8] truncate">{perk.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 2b. ƯU ĐIỂM NỔI BẬT */}
        {/* ========================================================= */}
        <section className="py-20 border-t border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {FEATURE_HIGHLIGHTS.map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.title} className="glass-card p-5">
                    <div
                      className="icon-glow w-11 h-11 mb-4"
                      style={{ color: f.color, ['--glow' as string]: `${f.color}88` }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-[#F8FAFC] mb-1.5">{f.title}</h3>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 3. SAMPLE GALLERY */}
        {/* ========================================================= */}
        <SampleGallery />

        {/* ========================================================= */}
        {/* 4. USE CASES */}
        {/* ========================================================= */}
        <section className="py-24 bg-[#0E1628]/60 border-t border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-xs uppercase tracking-widest text-[#C4B5FD] font-bold bg-[#8B5CF6]/10 px-3 py-1 rounded-full border border-[#8B5CF6]/30">
                Ứng dụng thực tế
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] mt-4">
                Tối ưu cho nhà bán lẻ và người sáng tạo nội dung
              </h2>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-3">
                Tạo nội dung video hấp dẫn để gia tăng chuyển đổi và lượng tương tác mà không tốn chi phí thuê ekip quay phim.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: ShoppingBag,
                  title: 'Thương mại điện tử (E-commerce)',
                  desc: 'Tạo video cận cảnh tính năng sản phẩm, chất liệu vải, góc xoay 360 độ sống động để đưa vào trang sản phẩm Shopee, Lazada và TikTok Shop.',
                  color: '#FF9F1C',
                },
                {
                  icon: Flame,
                  title: 'Bán hàng Livestream & Giỏ hàng',
                  desc: 'Sản xuất video ngắn kích thích sự tò mò để đăng trước phiên livestream, hoặc video ghim đầu kênh gắn link sản phẩm tăng đơn tự nhiên.',
                  color: '#F472B6',
                },
                {
                  icon: Smartphone,
                  title: 'Nội dung Mạng xã hội (TikTok, Reels)',
                  desc: 'Tạo các video ngắn bắt trend, visual bắt mắt giúp trang của bạn liên tục có nội dung chất lượng cao mỗi ngày mà không bị cạn kiệt ý tưởng.',
                  color: '#22D3EE',
                },
                {
                  icon: Briefcase,
                  title: 'Quảng cáo ngắn & Marketing Agency',
                  desc: 'Nhân bản hàng chục phiên bản video với các góc bối cảnh khác nhau để chạy thử nghiệm A/B testing tối ưu chi phí CPM và CPA quảng cáo.',
                  color: '#A78BFA',
                },
              ].map((c) => {
                const Icon = c.icon;
                return (
                  <div key={c.title} className="glass-card p-6">
                    <div
                      className="icon-glow w-12 h-12 mb-5"
                      style={{ color: c.color, ['--glow' as string]: `${c.color}88` }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-[#F8FAFC] mb-2">{c.title}</h3>
                    <p className="text-xs leading-relaxed text-[#94A3B8]">{c.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 5. PRICING PREVIEW */}
        {/* ========================================================= */}
        <section className="aurora-bg py-24 border-t border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-xs uppercase tracking-widest text-[#C4B5FD] font-bold bg-[#8B5CF6]/10 px-3 py-1 rounded-full border border-[#8B5CF6]/30">
                Gói nạp Credit
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] mt-4">
                Bảng giá minh bạch, nạp một lần dùng khi cần
              </h2>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-3">
                Không đăng ký định kỳ, không trừ tiền tự động hàng tháng. Credit của bạn không có hạn sử dụng.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {CREDIT_PACKS.filter((p) => p.kind === 'credits').map((pack) => (
                <div
                  key={pack.id}
                  className={`relative flex flex-col justify-between rounded-2xl p-6 transition-all duration-300 ${
                    pack.popular
                      ? 'bg-[#1E1B4B]/80 border border-[#8B5CF6]/60 shadow-2xl md:-translate-y-3'
                      : 'glass-card'
                  }`}
                >
                  {pack.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#FF9F1C] text-[#0B1220] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-lg">
                      Phổ biến nhất
                    </div>
                  )}

                  <div>
                    <h3 className="text-xl font-bold text-[#F8FAFC]">{pack.name}</h3>
                    <p className="text-xs text-[#94A3B8] mt-1 min-h-[32px]">{pack.description}</p>

                    <div className="mt-4 mb-6">
                      <div className="text-3xl font-extrabold text-[#F8FAFC]">{formatVnd(pack.priceVnd)}</div>
                      <div className="text-xs font-semibold text-[#FF9F1C] mt-1">
                        Nhận {pack.credits} Credits (≈ {pack.videoMinutes} phút video · {formatVnd(pack.pricePerMinuteVnd ?? 0)}/phút)
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-xs text-[#94A3B8] border-t border-white/5 pt-4 mb-6">
                      {pack.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/checkout?pack=${pack.id}`}
                    className={`w-full py-3 rounded-full text-center font-bold text-sm transition-all ${
                      pack.popular
                        ? 'btn-glow'
                        : 'bg-white/5 hover:bg-white/10 border border-white/10 text-[#F8FAFC]'
                    }`}
                  >
                    Chọn gói này
                  </Link>
                </div>
              ))}
            </div>

            <div className="mt-12 text-center">
              <Link
                href="/pricing"
                className="text-sm font-semibold text-[#FF9F1C] hover:text-[#FFB347] inline-flex items-center gap-1 transition-colors"
              >
                <span>Xem chi tiết ma trận chi phí theo thời lượng và độ phân giải</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 6. FAQ */}
        {/* ========================================================= */}
        <FaqSection />

        {/* ========================================================= */}
        {/* 7. FINAL CTA */}
        {/* ========================================================= */}
        <section className="aurora-bg relative py-24 border-t border-[#1E293B] text-center overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 relative z-10">
            <h2 className="text-3xl sm:text-5xl font-extrabold text-[#F8FAFC] leading-tight">
              Sẵn sàng tạo những <span className="gradient-text-hero">video đầu tiên</span> của bạn?
            </h2>
            <p className="text-[#94A3B8] text-base max-w-xl mx-auto">
              Không cần cam kết hàng tháng. Bắt đầu ngay hôm nay để tạo các video ngắn chất lượng cho kênh bán hàng của bạn.
            </p>
            <div className="pt-2">
              <Link
                href="/create"
                className="btn-glow inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-bold text-base"
              >
                <Sparkles className="w-5 h-5" />
                <span>Bắt đầu tạo video ngay</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
