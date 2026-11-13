import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FaqSection from '@/components/FaqSection';
import {
  CREDIT_PACKS,
  CREDIT_COST_MATRIX,
  REGEN_WINDOW_DAYS,
  formatVnd,
  planMonthlyTotal,
  videosPerMonth,
} from '@/config/pricing';
import { CheckCircle2, Coins, ArrowRight, ShieldCheck, Sparkles, Layers, Zap } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bảng giá Gói Credit & Gói Tháng - SONNESTRA AI Video',
  description: 'Bảng giá nạp credit tạo video AI minh bạch, thanh toán chuyển khoản ngân hàng SePay tự động, không phí duy trì.',
};

export default function PricingPage() {
  const creditPacks = CREDIT_PACKS.filter((p) => p.kind === 'credits');
  const monthlyPlans = CREDIT_PACKS.filter((p) => p.kind === 'plan');

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
              Chi phí minh bạch • Kích hoạt tức thì
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F8FAFC]">
              Bảng giá nạp Credit & Gói Hội viên
            </h1>
            <p className="text-base sm:text-lg text-[#94A3B8]">
              Thanh toán chuyển khoản ngân hàng qua cổng SePay tự động 24/7. Credit mua một lần dùng khi cần, không phát sinh chi phí duy trì.
            </p>
          </div>

          {/* Section 1: Gói Credit mua một lần */}
          <div className="mb-20">
            <div className="flex items-center gap-2 mb-6">
              <Zap className="w-5 h-5 text-[#FF9F1C]" />
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                Gói Nạp Credit (Mua một lần, không hết hạn)
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {creditPacks.map((pack) => (
                <div
                  key={pack.id}
                  className={`bg-[#121B2E] border rounded-2xl p-6 sm:p-7 flex flex-col justify-between relative transition-all ${
                    pack.popular
                      ? 'border-[#FF9F1C] shadow-2xl lg:-translate-y-2'
                      : 'border-[#26324D] hover:border-[#3a4b73]'
                  }`}
                >
                  {pack.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#FF9F1C] text-[#0B1220] text-[11px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-md">
                      Phổ biến nhất
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#F8FAFC]">{pack.name}</h3>
                      <span className="p-2 rounded-xl bg-[#1A2540] text-[#FF9F1C]">
                        <Coins className="w-4 h-4" />
                      </span>
                    </div>

                    <p className="text-xs text-[#94A3B8] mt-2 min-h-[32px] leading-relaxed">
                      {pack.description}
                    </p>

                    <div className="mt-4 mb-5">
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
                        {formatVnd(pack.priceVnd)}
                      </div>
                      <div className="text-xs font-semibold text-[#FF9F1C] mt-1 flex items-center gap-1.5">
                        <span>+{pack.credits} Credits</span>
                        <span>•</span>
                        <span>≈ {pack.videoMinutes} phút video</span>
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-1">
                        Giá/phút: <span className="font-semibold text-[#F8FAFC]">{formatVnd(pack.pricePerMinuteVnd ?? 0)}</span>
                      </div>
                    </div>

                    <div className="border-t border-[#1A2540] pt-4 mb-6">
                      <ul className="space-y-2.5 text-xs text-[#94A3B8]">
                        {pack.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
                            <span className="leading-tight">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <Link
                    href={`/checkout?pack=${pack.id}`}
                    className={`w-full py-3 rounded-full text-center font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                      pack.popular
                        ? 'bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] shadow-md hover:scale-[1.02]'
                        : 'bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC]'
                    }`}
                  >
                    <span>Chọn mua {pack.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Gói thành viên (token chính + token hồi mỗi ngày) */}
          {monthlyPlans.length > 0 && (
            <div id="goi-thanh-vien" className="mb-20 scroll-mt-24">
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-5 h-5 text-[#34D399]" />
                <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                  Gói Thành Viên (hiệu lực 30 ngày)
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#94A3B8] mb-6">
                Gói cấp token chính khi đăng ký và hồi thêm token mỗi ngày trong kỳ. Token của gói hết hạn khi kết thúc kỳ. Token nạp thêm bên trên không hết hạn.
              </p>

              <div className="overflow-x-auto rounded-2xl border border-[#26324D] bg-[#121B2E]">
                <table className="w-full min-w-[760px] text-sm text-left">
                  <thead className="text-[11px] uppercase tracking-wider text-[#94A3B8] bg-[#0E1729]">
                    <tr>
                      <th className="px-4 py-3">Gói</th>
                      <th className="px-4 py-3 text-right">Token chính</th>
                      <th className="px-4 py-3 text-right">Hồi/ngày</th>
                      <th className="px-4 py-3 text-right">Hồi/{REGEN_WINDOW_DAYS} ngày</th>
                      <th className="px-4 py-3 text-right">Tổng token/tháng</th>
                      <th className="px-4 py-3 text-right">Video 5s/tháng</th>
                      <th className="px-4 py-3 text-right">Giá/tháng</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyPlans.map((plan) => (
                      <tr key={plan.id} className="border-t border-[#1A2540] hover:bg-[#1A2540]/40">
                        <td className="px-4 py-4">
                          <div className="font-bold text-[#F8FAFC]">{plan.name}</div>
                          <div className="text-xs text-[#94A3B8]">
                            Tối đa {plan.maxConcurrent} tác vụ chạy song song
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">{plan.credits.toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-4 text-right tabular-nums">{(plan.dailyRegenTokens ?? 0).toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {((plan.dailyRegenTokens ?? 0) * REGEN_WINDOW_DAYS).toLocaleString('vi-VN')}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums font-semibold text-[#F8FAFC]">
                          {planMonthlyTotal(plan).toLocaleString('vi-VN')}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">{videosPerMonth(plan).toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-4 text-right tabular-nums font-semibold text-[#34D399]">
                          {formatVnd(plan.priceVnd)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Link
                            href={`/checkout?pack=${plan.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#34D399] hover:bg-[#34D399]/90 text-[#0B1220] font-bold text-xs whitespace-nowrap"
                          >
                            Đăng ký <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[#94A3B8] mt-3">
                Quy đổi: 10 token = 1 video 5 giây (720p). Video 5s/tháng tính trên tổng token của một kỳ.
              </p>
            </div>
          )}

          {/* Credit Cost Matrix Table */}
          <div className="max-w-4xl mx-auto bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 mb-20 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-[#F8FAFC]">
                  Bảng quy đổi chi phí Credit cho mỗi lượt tạo Video
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Mỗi video chỉ trừ credit khi tác vụ được kết xuất thành công. Lỗi hệ thống sẽ hoàn 100% credit tự động.
                </p>
              </div>
              <div className="shrink-0">
                <span className="inline-flex items-center gap-1.5 bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/30 text-xs px-3 py-1 rounded-full font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Hoàn credit tự động khi lỗi</span>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#26324D] text-xs uppercase tracking-wider text-[#94A3B8]">
                    <th className="py-3 px-4 font-semibold">Thời lượng video</th>
                    <th className="py-3 px-4 font-semibold">Độ phân giải</th>
                    <th className="py-3 px-4 font-semibold">Tỉ lệ hỗ trợ</th>
                    <th className="py-3 px-4 font-semibold text-right">Chi phí Credit</th>
                    <th className="py-3 px-4 font-semibold text-right">Quy đổi ước tính</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2540] text-xs sm:text-sm">
                  {CREDIT_COST_MATRIX.map((item, idx) => (
                    <tr key={idx} className="hover:bg-[#1A2540]/50 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-[#F8FAFC]">
                        {item.duration === '5s'
                          ? '5 giây (1 đoạn Wan 2.2)'
                          : item.duration === '10s'
                          ? '10 giây (Chuỗi 2 đoạn)'
                          : '15 giây (Chuỗi 3 đoạn)'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${
                            item.resolution === '1080p'
                              ? 'bg-[#FF9F1C]/15 text-[#FF9F1C] border border-[#FF9F1C]/30'
                              : 'bg-[#1A2540] text-[#94A3B8]'
                          }`}
                        >
                          {item.resolution}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#94A3B8]">16:9, 9:16, 1:1</td>
                      <td className="py-3.5 px-4 text-right font-bold text-[#FF9F1C]">
                        {item.cost} credits
                      </td>
                      <td className="py-3.5 px-4 text-right text-[#94A3B8]">
                        ~{formatVnd(item.cost * 850)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* FAQ Section */}
          <FaqSection />
        </div>
      </main>

      <Footer />
    </div>
  );
}
