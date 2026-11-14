'use client';

import React, { useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SampleGallery from '@/components/SampleGallery';
import FaqSection from '@/components/FaqSection';
import { HERO_DEMO_VIDEO, HERO_DEMO_VIDEO_VERTICAL, HERO_POSTER } from '@/config/hero';
import { CREDIT_PACKS, formatVnd } from '@/config/pricing';
import { packName, packDescription, packFeatures } from '@/config/pack-i18n';
import { useLocale } from '@/components/i18n/LocaleProvider';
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
  Wand2,
  ChevronRight,
} from 'lucide-react';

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

/** Tiếng Anh cho ba bước (title, desc), theo đúng thứ tự của HOW_STEPS */
const HOW_TEXT_EN = [
  {
    title: 'Enter your script idea',
    desc: 'Describe the setting, subject, camera angle and action in plain language. Optionally upload up to 3 product images so the AI keeps your product’s look.',
  },
  {
    title: 'Choose duration and aspect ratio',
    desc: 'Pick a 5-second or 10-second clip. Choose a standard frame: 9:16 (TikTok/Reels), 16:9 (YouTube) or 1:1 (square), at standard or Full HD resolution.',
  },
  {
    title: 'Get your video in about 60 seconds',
    desc: 'Our modern GPU server cluster renders your video in roughly 60 seconds. Download a high-quality MP4 through a secure link, or edit it to create a new version.',
  },
];

/** Tiếng Anh cho dải ưu điểm, theo đúng thứ tự của HOW_PERKS */
const HOW_PERKS_EN = [
  { title: 'Fast', sub: 'Just 60 seconds' },
  { title: 'Secure', sub: 'Absolutely safe' },
  { title: 'High quality', sub: 'Full HD video' },
  { title: 'Easy to use', sub: 'Friendly for everyone' },
];

export default function LandingPage() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const steps = en ? HOW_STEPS.map((s, i) => ({ ...s, ...HOW_TEXT_EN[i] })) : HOW_STEPS;
  const perks = en ? HOW_PERKS.map((p, i) => ({ ...p, ...HOW_PERKS_EN[i] })) : HOW_PERKS;
  const [heroRatio, setHeroRatio] = useState<'16:9' | '9:16'>('16:9');

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col selection:bg-[#FF9F1C] selection:text-[#0B1220]">
      <Navbar />

      {/* Preload ảnh LCP của hero: React đưa thẻ này lên <head>, trình duyệt tải ảnh ngay thay vì chờ CSS và JS */}
      <link rel="preload" as="image" href="/images/hero-bg.webp" fetchPriority="high" />
      <link rel="preload" as="image" href={HERO_POSTER} fetchPriority="high" />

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
            width={1600}
            height={857}
            fetchPriority="high"
            decoding="async"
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
                  <span>{v('Nền tảng Video AI thế hệ mới tại Việt Nam', 'The new-generation AI video platform in Vietnam')}</span>
                  <span className="text-base leading-none" aria-hidden>🇻🇳</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                  {en ? (
                    <>
                      Create cinematic <span className="gradient-text-hero">AI</span> video
                      <br className="hidden sm:block" /> from just a{' '}
                      <span className="gradient-text-hero">text prompt</span>
                    </>
                  ) : (
                    <>
                      Tạo video <span className="gradient-text-hero">AI</span> chuẩn điện ảnh
                      <br className="hidden sm:block" /> ảnh chỉ từ{' '}
                      <span className="gradient-text-hero">câu lệnh văn bản</span>
                    </>
                  )}
                </h1>

                <p className="text-base sm:text-lg text-[#94A3B8] max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  {v('Biến ý tưởng thành video ngắn thu hút cho TikTok, Reels và quảng cáo bán hàng trong 60 giây — không cần máy tính cấu hình cao hay kỹ năng dựng phim.', 'Turn ideas into short, engaging videos for TikTok, Reels and sales ads in 60 seconds — no high-end computer or filmmaking skills needed.')}
                </p>

                {/* CTAs */}
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                  <Link
                    href="/create"
                    className="btn-glow w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full font-bold text-base"
                  >
                    <Wand2 className="w-5 h-5" />
                    <span>{v('Tạo video ngay', 'Create video now')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <a
                    href="#gallery"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0F172A]/60 hover:bg-[#1A2540] backdrop-blur border border-[#334155] hover:border-[#8B5CF6]/60 text-[#F8FAFC] px-8 py-3.5 rounded-full font-semibold text-base transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{v('Xem demo', 'Watch demo')}</span>
                  </a>
                </div>

                {/* Trust badges */}
                <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs text-[#94A3B8]">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                    <span>{v('Chuyển khoản SePay kích hoạt tức thì', 'SePay bank transfer activates instantly')}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                    <span>{v('Hoàn credit tự động nếu lỗi', 'Automatic credit refund on errors')}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                    <span>{v('Bản quyền thương mại đầy đủ', 'Full commercial rights')}</span>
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
                            alt={v('Nhân vật mẫu được tạo bằng SONNESTRA AI', 'Sample character created with SONNESTRA AI')}
                            width={900}
                            height={959}
                            fetchPriority="high"
                            decoding="async"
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
                            {v('“Cận cảnh giọt serum hoa cúc rơi chậm, ánh bình minh vàng óng 4K”', '“Close-up of a chamomile serum drop falling slowly, golden dawn light, 4K”')}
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
        {/* 2. CÁCH HOẠT ĐỘNG (3 BƯỚC ĐƠN GIẢN) */}
        {/* ========================================================= */}
        <section id="features" className="relative py-24 border-t border-[#1E293B] bg-[#0E1628]/60 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-14">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E9D5FF] bg-[#8B5CF6]/15 px-4 py-1.5 rounded-full border border-[#8B5CF6]/40">
                <Play className="w-3 h-3 fill-current text-[#C084FC]" />
                {v('Chỉ 3 bước đơn giản', 'Just 3 simple steps')}
              </span>
              <h2 className="mt-5 text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">{v('Cách tạo video với', 'How to create a video with')}</h2>
              <p className="gradient-text-hero mt-1 text-5xl sm:text-6xl font-black italic tracking-tight">SONNESTRA</p>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-4">
                {v('Từ ý tưởng đến sản phẩm video sẵn sàng đăng tải chỉ trong 3 thao tác đơn giản.', 'From idea to a video ready to publish in just 3 simple actions.')}
              </p>
            </div>

            <div className="flex flex-col md:flex-row items-stretch gap-6 lg:gap-4">
              {steps.map((step, i) => (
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

                  {i < steps.length - 1 && (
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
              {perks.map((perk, i) => (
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
                {v('Ứng dụng thực tế', 'Real-world use')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] mt-4">
                {v('Tối ưu cho nhà bán lẻ và người sáng tạo nội dung', 'Built for retailers and content creators')}
              </h2>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-3">
                {v('Tạo nội dung video hấp dẫn để gia tăng chuyển đổi và lượng tương tác mà không tốn chi phí thuê ekip quay phim.', 'Create engaging video content to lift conversions and engagement without the cost of a film crew.')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: ShoppingBag,
                  title: en ? 'E-commerce' : 'Thương mại điện tử (E-commerce)',
                  desc: en ? 'Create close-up videos of product features and fabric texture, plus vivid 360° rotations, for your Shopee, Lazada and TikTok Shop product pages.' : 'Tạo video cận cảnh tính năng sản phẩm, chất liệu vải, góc xoay 360 độ sống động để đưa vào trang sản phẩm Shopee, Lazada và TikTok Shop.',
                  color: '#FF9F1C',
                },
                {
                  icon: Flame,
                  title: en ? 'Livestream Sales & Shopping Carts' : 'Bán hàng Livestream & Giỏ hàng',
                  desc: en ? 'Make short clips that spark curiosity to post before a livestream, or pinned videos with product links to grow orders organically.' : 'Sản xuất video ngắn kích thích sự tò mò để đăng trước phiên livestream, hoặc video ghim đầu kênh gắn link sản phẩm tăng đơn tự nhiên.',
                  color: '#F472B6',
                },
                {
                  icon: Smartphone,
                  title: en ? 'Social media (TikTok, Reels)' : 'Nội dung Mạng xã hội (TikTok, Reels)',
                  desc: en ? 'Make trending short videos with striking visuals so your page always has high-quality content each day without running out of ideas.' : 'Tạo các video ngắn bắt trend, visual bắt mắt giúp trang của bạn liên tục có nội dung chất lượng cao mỗi ngày mà không bị cạn kiệt ý tưởng.',
                  color: '#22D3EE',
                },
                {
                  icon: Briefcase,
                  title: en ? 'Short ads & marketing agencies' : 'Quảng cáo ngắn & Marketing Agency',
                  desc: en ? 'Generate dozens of versions with different settings for A/B testing, to optimise your ad CPM and CPA costs.' : 'Nhân bản hàng chục phiên bản video với các góc bối cảnh khác nhau để chạy thử nghiệm A/B testing tối ưu chi phí CPM và CPA quảng cáo.',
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
                {v('Gói nạp Credit', 'Credit packs')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] mt-4">
                {v('Bảng giá minh bạch, nạp một lần dùng khi cần', 'Transparent pricing: pay once, use when you need')}
              </h2>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-3">
                {v('Không đăng ký định kỳ, không trừ tiền tự động hàng tháng. Credit của bạn không có hạn sử dụng.', 'No recurring subscription and no automatic monthly charges. Your credits never expire.')}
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
                      {v('Phổ biến nhất', 'Most popular')}
                    </div>
                  )}

                  <div>
                    <h3 className="text-xl font-bold text-[#F8FAFC]">{packName(pack, en)}</h3>
                    <p className="text-xs text-[#94A3B8] mt-1 min-h-[32px]">{packDescription(pack, en)}</p>

                    <div className="mt-4 mb-6">
                      <div className="text-3xl font-extrabold text-[#F8FAFC]">{formatVnd(pack.priceVnd)}</div>
                      <div className="text-xs font-semibold text-[#FF9F1C] mt-1">
                        {v(
                          `Nhận ${pack.credits} Credits (≈ ${pack.videoMinutes} phút video · ${formatVnd(pack.pricePerMinuteVnd ?? 0)}/phút)`,
                          `Get ${pack.credits} Credits (≈ ${pack.videoMinutes} min of video · ${formatVnd(pack.pricePerMinuteVnd ?? 0)}/min)`
                        )}
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-xs text-[#94A3B8] border-t border-white/5 pt-4 mb-6">
                      {packFeatures(pack, en).map((f, i) => (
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
                    {v('Chọn gói này', 'Choose this pack')}
                  </Link>
                </div>
              ))}
            </div>

            <div className="mt-12 text-center">
              <Link
                href="/pricing"
                className="text-sm font-semibold text-[#FF9F1C] hover:text-[#FFB347] inline-flex items-center gap-1 transition-colors"
              >
                <span>{v('Xem chi tiết ma trận chi phí theo thời lượng và độ phân giải', 'See the full cost matrix by duration and resolution')}</span>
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
              {en ? (
                <>Ready to create your <span className="gradient-text-hero">first video</span>?</>
              ) : (
                <>Sẵn sàng tạo những <span className="gradient-text-hero">video đầu tiên</span> của bạn?</>
              )}
            </h2>
            <p className="text-[#94A3B8] text-base max-w-xl mx-auto">
              {v('Không cần cam kết hàng tháng. Bắt đầu ngay hôm nay để tạo các video ngắn chất lượng cho kênh bán hàng của bạn.', 'No monthly commitment. Start today and create short videos of quality for your sales channel.')}
            </p>
            <div className="pt-2">
              <Link
                href="/create"
                className="btn-glow inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-bold text-base"
              >
                <Sparkles className="w-5 h-5" />
                <span>{v('Bắt đầu tạo video ngay', 'Start creating video now')}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
