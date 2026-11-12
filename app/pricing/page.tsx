import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FaqSection from '@/components/FaqSection';
import { CREDIT_PACKS, CREDIT_COST_MATRIX, formatVnd } from '@/config/pricing';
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
                      ? 'border-[#FF9F1C] shadow-2xl shadow-[#FF9F1C]/15 lg:-translate-y-2'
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
                        <span>~{Math.round(pack.priceVnd / pack.credits)} đ / credit</span>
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
                        ? 'bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] shadow-md shadow-[#FF9F1C]/25 hover:scale-[1.02]'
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

          {/* Section 2: Gói Đăng Ký Tháng (Plans) */}
          <div className="mb-20">
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-5 h-5 text-[#34D399]" />
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                Gói Đăng Ký Tháng (Mở rộng công suất xử lý đồng thời)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8] mb-6">
              Dành cho đội ngũ sản xuất nội dung tần suất cao: mở khóa giới hạn chạy đồng thời nhiều video và hàng đợi ưu tiên.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {monthlyPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="bg-[#121B2E] border-2 border-[#34D399]/40 hover:border-[#34D399] rounded-2xl p-6 sm:p-8 flex flex-col justify-between relative shadow-xl shadow-[#34D399]/5 transition-all"
                >
                  <div className="absolute -top-3 right-6 bg-[#34D399] text-[#0B1220] text-[11px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider">
                    Hiệu lực 30 ngày
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-[#F8FAFC]">{plan.name}</h3>
                      <span className="p-2.5 rounded-xl bg-[#34D399]/15 text-[#34D399]">
                        <Sparkles className="w-5 h-5" />
                      </span>
                    </div>

                    <p className="text-xs text-[#94A3B8] mt-2 min-h-[34px] leading-relaxed">
                      {plan.description}
                    </p>

                    <div className="mt-5 mb-6">
                      <div className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">
                        {formatVnd(plan.priceVnd)}
                        <span className="text-sm font-normal text-[#94A3B8]"> / tháng</span>
                      </div>
                      <div className="text-xs font-semibold text-[#34D399] mt-1.5 flex items-center gap-1.5">
                        <span>Cấp {plan.credits} Credits / kỳ</span>
                        <span>•</span>
                        <span>Tối đa {plan.maxConcurrent} tác vụ chạy song song</span>
                      </div>
                    </div>

                    <div className="border-t border-[#1A2540] pt-5 mb-8">
                      <span className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider block mb-3">
                        Đặc quyền gói hội viên:
                      </span>
                      <ul className="space-y-3 text-xs text-[#94A3B8]">
                        {plan.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                            <span className="leading-tight">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <Link
                    href={`/checkout?pack=${plan.id}`}
                    className="w-full py-3.5 rounded-full text-center font-bold text-sm transition-all flex items-center justify-center gap-2 bg-[#34D399] hover:bg-[#34D399]/90 text-[#0B1220] shadow-md shadow-[#34D399]/25 hover:scale-[1.02]"
                  >
                    <span>Đăng ký {plan.name}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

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
