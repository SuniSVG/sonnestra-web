'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SampleGallery from '@/components/SampleGallery';
import FaqSection from '@/components/FaqSection';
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
  Clock,
  ShieldCheck,
  CreditCard,
  Building,
} from 'lucide-react';

export default function LandingPage() {
  const [heroRatio, setHeroRatio] = useState<'16:9' | '9:16'>('16:9');

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col selection:bg-[#FF9F1C] selection:text-[#0B1220]">
      <Navbar />

      <main className="flex-1">
        {/* ========================================================= */}
        {/* 1. HERO SECTION */}
        {/* ========================================================= */}
        <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden">
          {/* Subtle glow background */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-[#FF9F1C]/15 to-[#34D399]/5 rounded-full blur-[120px] pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <div className="inline-flex items-center gap-2 bg-[#121B2E] border border-[#26324D] px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#FF9F1C] shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Nền tảng Video AI thế hệ mới tại Việt Nam</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F8FAFC] leading-[1.15]">
                Tạo video AI chuẩn điện ảnh chỉ từ câu lệnh văn bản
              </h1>

              <p className="text-base sm:text-lg text-[#94A3B8] max-w-2xl mx-auto leading-relaxed">
                Biến ý tưởng thành video ngắn thu hút cho TikTok, Reels và quảng cáo bán hàng trong 60 giây — không cần máy tính cấu hình cao hay kỹ năng dựng phim.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <Link
                  href="/create"
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-8 py-3.5 rounded-full font-bold text-base transition-all shadow-lg shadow-[#FF9F1C]/25 hover:scale-105 active:scale-95"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>Tạo video ngay</span>
                </Link>

                <Link
                  href="/pricing"
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] text-[#F8FAFC] px-8 py-3.5 rounded-full font-semibold text-base transition-colors"
                >
                  <span>Xem bảng giá</span>
                  <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
                </Link>
              </div>

              {/* Trust badges */}
              <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-[#94A3B8]">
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

            {/* Hero Video Showcase with 16:9 & 9:16 toggle */}
            <div className="mt-12 max-w-4xl mx-auto">
              {/* Ratio switcher pills */}
              <div className="flex justify-center mb-4">
                <div className="bg-[#121B2E] p-1 rounded-full border border-[#26324D] inline-flex items-center gap-1">
                  <button
                    onClick={() => setHeroRatio('16:9')}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      heroRatio === '16:9'
                        ? 'bg-[#FF9F1C] text-[#0B1220] shadow-sm'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Bản Ngang (16:9 Màn hình rộng)
                  </button>
                  <button
                    onClick={() => setHeroRatio('9:16')}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      heroRatio === '9:16'
                        ? 'bg-[#FF9F1C] text-[#0B1220] shadow-sm'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Bản Dọc (9:16 TikTok / Reels)
                  </button>
                </div>
              </div>

              {/* Video Player Mockup */}
              <div className="relative bg-[#121B2E] p-2 sm:p-3 rounded-2xl border border-[#26324D] shadow-2xl shadow-black/60">
                <div
                  className={`relative bg-black rounded-xl overflow-hidden mx-auto transition-all duration-300 ${
                    heroRatio === '16:9' ? 'aspect-[16/9] w-full' : 'aspect-[9/16] max-w-[340px]'
                  }`}
                >
                  <video
                    src={
                      heroRatio === '16:9'
                        ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
                        : 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4'
                    }
                    poster={
                      heroRatio === '16:9'
                        ? 'https://picsum.photos/seed/sonnestra_hero_169/1280/720'
                        : 'https://picsum.photos/seed/sonnestra_hero_916/720/1280'
                    }
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                  />

                  {/* Overlay prompt badge */}
                  <div className="absolute bottom-4 left-4 right-4 bg-[#0B1220]/80 backdrop-blur-md p-3 rounded-xl border border-white/10 text-xs flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <Sparkles className="w-4 h-4 text-[#FF9F1C] shrink-0" />
                      <span className="font-mono text-[#F8FAFC] truncate">
                        &ldquo;Cận cảnh giọt serum hoa cúc rơi chậm, phản chiếu ánh bình minh vàng óng 4K&rdquo;
                      </span>
                    </div>
                    <span className="shrink-0 bg-[#FF9F1C]/20 text-[#FF9F1C] text-[10px] font-bold px-2 py-0.5 rounded">
                      Kết xuất 60s
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 2. CÁCH HOẠT ĐỘNG (3 BƯỚC ĐƠN GIẢN) */}
        {/* ========================================================= */}
        <section id="features" className="py-20 bg-[#121B2E]/50 border-t border-[#26324D]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
                Quy trình 3 bước
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-3">
                Cách tạo video với SONNESTRA
              </h2>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-2">
                Từ ý tưởng đến sản phẩm video sẵn sàng đăng tải chỉ trong 3 thao tác đơn giản.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
              {/* Step 1 */}
              <div className="bg-[#121B2E] border border-[#26324D] rounded-xl p-6 relative hover:border-[#FF9F1C]/40 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#1A2540] border border-[#26324D] text-[#FF9F1C] flex items-center justify-center font-bold text-lg mb-4 shadow-sm">
                    01
                  </div>
                  <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">
                    Nhập ý tưởng kịch bản
                  </h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Mô tả bối cảnh, chủ thể, góc máy và hành động bằng tiếng Việt tự nhiên. Tùy chọn tải lên tối đa 3 ảnh sản phẩm để AI giữ đúng nhận diện mẫu.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#1A2540] text-xs text-[#94A3B8] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF9F1C]" />
                  <span>Hỗ trợ gợi ý prompt thông minh</span>
                </div>
              </div>

              {/* Step 2 */}
              <div className="bg-[#121B2E] border border-[#26324D] rounded-xl p-6 relative hover:border-[#FF9F1C]/40 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#1A2540] border border-[#26324D] text-[#FF9F1C] flex items-center justify-center font-bold text-lg mb-4 shadow-sm">
                    02
                  </div>
                  <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">
                    Chọn thời lượng và tỉ lệ
                  </h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Tùy chọn thời lượng 5 giây hoặc 10 giây. Lựa chọn khung hình chuẩn: 9:16 (TikTok/Reels), 16:9 (YouTube) hoặc 1:1 (vuông) cùng độ phân giải tiêu chuẩn hoặc Full HD.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#1A2540] text-xs text-[#94A3B8] flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-[#FF9F1C]" />
                  <span>Chi phí credit minh bạch theo thông số</span>
                </div>
              </div>

              {/* Step 3 */}
              <div className="bg-[#121B2E] border border-[#26324D] rounded-xl p-6 relative hover:border-[#FF9F1C]/40 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#1A2540] border border-[#26324D] text-[#34D399] flex items-center justify-center font-bold text-lg mb-4 shadow-sm">
                    03
                  </div>
                  <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">
                    Nhận video trong 60 giây
                  </h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    Cụm máy chủ GPU tiến hành kết xuất tự động. Bạn có thể xem trước, tải về tệp MP4 độ nét cao qua liên kết bảo mật hoặc chỉnh sửa tạo phiên bản mới.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-[#1A2540] text-xs text-[#34D399] flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Tải về trực tiếp không gắn watermark</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 3. SAMPLE GALLERY */}
        {/* ========================================================= */}
        <SampleGallery />

        {/* ========================================================= */}
        {/* 4. USE CASES (CÁC TRƯỜNG HỢP SỬ DỤNG) */}
        {/* ========================================================= */}
        <section className="py-20 bg-[#121B2E]/40 border-t border-[#26324D]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
                Ứng dụng thực tế
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-3">
                Tối ưu cho nhà bán lẻ và người sáng tạo nội dung
              </h2>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-2">
                Tạo nội dung video hấp dẫn để gia tăng chuyển đổi và lượng tương tác mà không tốn chi phí thuê ekip quay phim.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Card 1 */}
              <div className="bg-[#121B2E] border border-[#26324D] rounded-xl p-6 hover:border-[#FF9F1C]/40 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#F8FAFC] mb-2">
                  Thương mại điện tử (E-commerce)
                </h3>
                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  Tạo video cận cảnh tính năng sản phẩm, chất liệu vải, góc xoay 360 độ sống động để đưa vào trang sản phẩm Shopee, Lazada và TikTok Shop.
                </p>
              </div>

              {/* Card 2 */}
              <div className="bg-[#121B2E] border border-[#26324D] rounded-xl p-6 hover:border-[#FF9F1C]/40 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center mb-4">
                  <Flame className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#F8FAFC] mb-2">
                  Bán hàng Livestream & Giỏ hàng
                </h3>
                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  Sản xuất video ngắn kích thích sự tò mò để đăng trước phiên livestream, hoặc video ghim đầu kênh gắn link sản phẩm tăng đơn tự nhiên.
                </p>
              </div>

              {/* Card 3 */}
              <div className="bg-[#121B2E] border border-[#26324D] rounded-xl p-6 hover:border-[#FF9F1C]/40 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center mb-4">
                  <Smartphone className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#F8FAFC] mb-2">
                  Nội dung Mạng xã hội (TikTok, Reels)
                </h3>
                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  Tạo các video ngắn bắt trend, visual bắt mắt giúp trang của bạn liên tục có nội dung chất lượng cao mỗi ngày mà không bị cạn kiệt ý tưởng.
                </p>
              </div>

              {/* Card 4 */}
              <div className="bg-[#121B2E] border border-[#26324D] rounded-xl p-6 hover:border-[#FF9F1C]/40 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-[#FF9F1C]/10 text-[#FF9F1C] flex items-center justify-center mb-4">
                  <Briefcase className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#F8FAFC] mb-2">
                  Quảng cáo ngắn & Marketing Agency
                </h3>
                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  Nhân bản hàng chục phiên bản video với các góc bối cảnh khác nhau để chạy thử nghiệm A/B testing tối ưu chi phí CPM và CPA quảng cáo.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 5. PRICING PREVIEW */}
        {/* ========================================================= */}
        <section className="py-20 bg-[#0B1220] border-t border-[#26324D]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
                Gói nạp Credit
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-3">
                Bảng giá minh bạch, nạp một lần dùng khi cần
              </h2>
              <p className="text-[#94A3B8] text-sm sm:text-base mt-2">
                Không đăng ký định kỳ, không trừ tiền tự động hàng tháng. Credit của bạn không có hạn sử dụng.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {CREDIT_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  className={`bg-[#121B2E] border rounded-2xl p-6 flex flex-col justify-between relative transition-all ${
                    pack.popular
                      ? 'border-[#FF9F1C] shadow-xl shadow-[#FF9F1C]/15 -translate-y-2'
                      : 'border-[#26324D] hover:border-[#3a4b73]'
                  }`}
                >
                  {pack.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#FF9F1C] text-[#0B1220] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
                      Phổ biến nhất
                    </div>
                  )}

                  <div>
                    <h3 className="text-xl font-bold text-[#F8FAFC]">{pack.name}</h3>
                    <p className="text-xs text-[#94A3B8] mt-1 min-h-[32px]">{pack.description}</p>

                    <div className="mt-4 mb-6">
                      <div className="text-3xl font-extrabold text-[#F8FAFC]">
                        {formatVnd(pack.priceVnd)}
                      </div>
                      <div className="text-xs font-semibold text-[#FF9F1C] mt-1">
                        Nhận {pack.credits} Credits (~{Math.round(pack.priceVnd / pack.credits)} đ / credit)
                      </div>
                    </div>

                    <ul className="space-y-2.5 text-xs text-[#94A3B8] border-t border-[#1A2540] pt-4 mb-6">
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
                        ? 'bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] shadow-md shadow-[#FF9F1C]/20'
                        : 'bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC]'
                    }`}
                  >
                    Chọn gói này
                  </Link>
                </div>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/pricing"
                className="text-sm font-semibold text-[#FF9F1C] hover:underline inline-flex items-center gap-1"
              >
                <span>Xem chi tiết ma trận chi phí theo thời lượng và độ phân giải</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 6. FAQ ACCORDION */}
        {/* ========================================================= */}
        <FaqSection />

        {/* ========================================================= */}
        {/* 7. FINAL CALL TO ACTION */}
        {/* ========================================================= */}
        <section className="py-20 bg-gradient-to-b from-[#0B1220] to-[#121B2E] border-t border-[#26324D] text-center">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">
              Sẵn sàng tạo những video đầu tiên của bạn?
            </h2>
            <p className="text-[#94A3B8] text-base max-w-xl mx-auto">
              Không cần cam kết hàng tháng. Bắt đầu ngay hôm nay để tạo các video ngắn chất lượng cho kênh bán hàng của bạn.
            </p>
            <div className="pt-2">
              <Link
                href="/create"
                className="inline-flex items-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-8 py-3.5 rounded-full font-bold text-base transition-all shadow-lg shadow-[#FF9F1C]/25 hover:scale-105 active:scale-95"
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
