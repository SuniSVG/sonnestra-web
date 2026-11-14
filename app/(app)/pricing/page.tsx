import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FaqSection from '@/components/FaqSection';
import {
  CREDIT_PACKS,
  CREDIT_COST_MATRIX,
  durationLabel,
  REGEN_WINDOW_DAYS,
  formatVnd,
  planMonthlyTotal,
  videosPerMonth,
  videoSecondsOf,
  videoChunksOf,
  type CreditPack,
  type VideoDuration,
} from '@/config/pricing';
import { CheckCircle2, Coins, ArrowRight, ShieldCheck, Layers, Zap } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return {
    title: en
      ? 'Credit Packs & Membership Pricing - SONNESTRA AI Video'
      : 'Bảng giá Gói Credit & Gói Tháng - SONNESTRA AI Video',
    description: en
      ? 'Transparent AI video credit pricing with automatic bank transfer payments through SePay and no maintenance fees.'
      : 'Bảng giá nạp credit tạo video AI minh bạch, thanh toán chuyển khoản ngân hàng SePay tự động, không phí duy trì.',
  };
}

/** Bản dịch tiếng Anh của tên, mô tả và đặc tính từng gói (dữ liệu gốc trong config là tiếng Việt). */
const PACK_EN: Record<string, { name: string; description: string; features?: string[] }> = {
  pack_trial: {
    name: 'Trial',
    description: 'A first-time try-out for new users. Each account can buy it once.',
    features: [
      '30 credits for video generation',
      'Enough for 3 five-second segments (720p)',
      'Supports both Text-to-Video & Image-to-Video',
      'One purchase per account',
      'Automatic credit refund on system errors',
    ],
  },
  pack_topup: {
    name: 'Quick Top-up',
    description: 'Flexible top-up when you only need a few more credits.',
    features: [
      '60 credits, usable immediately',
      '6 five-second segments or 3 ten-second videos (720p)',
      'Full support for 16:9, 9:16 and 1:1',
      'Videos stored on high-speed VPS servers',
      'Credits never expire',
    ],
  },
  pack_boost: {
    name: 'Power Top-up',
    description: 'More credits at a lower price per minute for regular use.',
    features: [
      '120 credits, usable immediately',
      '12 five-second segments or 6 ten-second videos (720p)',
      'Full support for 16:9, 9:16 and 1:1',
      'Videos stored on high-speed VPS servers',
      'Credits never expire',
    ],
  },
  member_starter: {
    name: 'Starter Plan',
    description: '80 main tokens at sign-up, plus 20 tokens regenerated daily.',
  },
  member_creator: {
    name: 'Creator Plan',
    description: '200 main tokens at sign-up, plus 40 tokens regenerated daily.',
  },
  member_agency: {
    name: 'Business Plan',
    description: '500 main tokens at sign-up, plus 80 tokens regenerated daily.',
  },
  member_bulk: {
    name: 'Production Plan',
    description: '1,333 main tokens at sign-up, plus 150 tokens regenerated daily.',
  },
};

function packName(pack: CreditPack, en: boolean) {
  return en ? PACK_EN[pack.id]?.name ?? pack.name : pack.name;
}
function packDescription(pack: CreditPack, en: boolean) {
  return en ? PACK_EN[pack.id]?.description ?? pack.description : pack.description;
}
function packFeatures(pack: CreditPack, en: boolean) {
  return en ? PACK_EN[pack.id]?.features ?? pack.features : pack.features;
}

/** Nhãn thời lượng bằng tiếng Anh (VN dùng durationLabel từ config). */
function durationText(d: VideoDuration, en: boolean) {
  if (!en) return durationLabel(d);
  const secs = videoSecondsOf(d);
  const chunks = videoChunksOf(d);
  return chunks === 1 ? `${secs} seconds (1 Wan 2.2 segment)` : `${secs} seconds (chain of ${chunks} segments)`;
}

export default async function PricingPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const nf = (n: number) => n.toLocaleString(en ? 'en-US' : 'vi-VN');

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
              {v('Chi phí minh bạch • Kích hoạt tức thì', 'Transparent pricing • Instant activation')}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F8FAFC]">
              {v('Bảng giá nạp Credit & Gói Hội viên', 'Credit Top-up & Membership Pricing')}
            </h1>
            <p className="text-base sm:text-lg text-[#94A3B8]">
              {v(
                'Thanh toán chuyển khoản ngân hàng qua cổng SePay tự động 24/7. Credit mua một lần dùng khi cần, không phát sinh chi phí duy trì.',
                'Pay by bank transfer through SePay, automatically 24/7. Credits bought once are used when you need them, with no maintenance fees.'
              )}
            </p>
          </div>

          {/* Section 1: Gói Credit mua một lần */}
          <div className="mb-20">
            <div className="flex items-center gap-2 mb-6">
              <Zap className="w-5 h-5 text-[#FF9F1C]" />
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">
                {v('Gói Nạp Credit (Mua một lần, không hết hạn)', 'Credit Packs (one-time purchase, never expire)')}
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
                      {v('Phổ biến nhất', 'Most popular')}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#F8FAFC]">{packName(pack, en)}</h3>
                      <span className="p-2 rounded-xl bg-[#1A2540] text-[#FF9F1C]">
                        <Coins className="w-4 h-4" />
                      </span>
                    </div>

                    <p className="text-xs text-[#94A3B8] mt-2 min-h-[32px] leading-relaxed">
                      {packDescription(pack, en)}
                    </p>

                    <div className="mt-4 mb-5">
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC]">
                        {formatVnd(pack.priceVnd)}
                      </div>
                      <div className="text-xs font-semibold text-[#FF9F1C] mt-1 flex items-center gap-1.5">
                        <span>+{pack.credits} Credits</span>
                        <span>•</span>
                        <span>
                          {v(`≈ ${pack.videoMinutes} phút video`, `≈ ${pack.videoMinutes} min of video`)}
                        </span>
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-1">
                        {v('Giá/phút:', 'Price per minute:')}{' '}
                        <span className="font-semibold text-[#F8FAFC]">{formatVnd(pack.pricePerMinuteVnd ?? 0)}</span>
                      </div>
                    </div>

                    <div className="border-t border-[#1A2540] pt-4 mb-6">
                      <ul className="space-y-2.5 text-xs text-[#94A3B8]">
                        {packFeatures(pack, en).map((feature, idx) => (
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
                    <span>{v(`Chọn mua ${packName(pack, en)}`, `Buy ${packName(pack, en)}`)}</span>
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
                  {v('Gói Thành Viên (hiệu lực 30 ngày)', 'Membership Plans (valid 30 days)')}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#94A3B8] mb-6">
                {v(
                  'Gói cấp token chính khi đăng ký và hồi thêm token mỗi ngày trong kỳ. Token của gói hết hạn khi kết thúc kỳ. Token nạp thêm bên trên không hết hạn.',
                  'Plans grant main tokens at sign-up and regenerate tokens daily during the period. Plan tokens expire when the period ends. Top-up credits above never expire.'
                )}
              </p>

              <div className="overflow-x-auto rounded-2xl border border-[#26324D] bg-[#121B2E]">
                <table className="w-full min-w-[760px] text-sm text-left">
                  <thead className="text-[11px] uppercase tracking-wider text-[#94A3B8] bg-[#0E1729]">
                    <tr>
                      <th className="px-4 py-3">{v('Gói', 'Plan')}</th>
                      <th className="px-4 py-3 text-right">{v('Token chính', 'Main tokens')}</th>
                      <th className="px-4 py-3 text-right">{v('Hồi/ngày', 'Regen/day')}</th>
                      <th className="px-4 py-3 text-right">{v(`Hồi/${REGEN_WINDOW_DAYS} ngày`, `Regen/${REGEN_WINDOW_DAYS} days`)}</th>
                      <th className="px-4 py-3 text-right">{v('Tổng token/tháng', 'Total tokens/month')}</th>
                      <th className="px-4 py-3 text-right">{v('Video 5s/tháng', '5s videos/month')}</th>
                      <th className="px-4 py-3 text-right">{v('Giá/tháng', 'Price/month')}</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyPlans.map((plan) => (
                      <tr key={plan.id} className="border-t border-[#1A2540] hover:bg-[#1A2540]/40">
                        <td className="px-4 py-4">
                          <div className="font-bold text-[#F8FAFC]">{packName(plan, en)}</div>
                          <div className="text-xs text-[#94A3B8]">
                            {v(
                              `Tối đa ${plan.maxConcurrent} tác vụ chạy song song`,
                              `Up to ${plan.maxConcurrent} jobs running in parallel`
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">{nf(plan.credits)}</td>
                        <td className="px-4 py-4 text-right tabular-nums">{nf(plan.dailyRegenTokens ?? 0)}</td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {nf((plan.dailyRegenTokens ?? 0) * REGEN_WINDOW_DAYS)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums font-semibold text-[#F8FAFC]">
                          {nf(planMonthlyTotal(plan))}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">{nf(videosPerMonth(plan))}</td>
                        <td className="px-4 py-4 text-right tabular-nums font-semibold text-[#34D399]">
                          {formatVnd(plan.priceVnd)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Link
                            href={`/checkout?pack=${plan.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#34D399] hover:bg-[#34D399]/90 text-[#0B1220] font-bold text-xs whitespace-nowrap"
                          >
                            {v('Đăng ký', 'Subscribe')} <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[#94A3B8] mt-3">
                {v(
                  'Quy đổi: 10 token = 1 video 5 giây (720p). Video 5s/tháng tính trên tổng token của một kỳ.',
                  'Conversion: 10 tokens = 1 five-second video (720p). Five-second videos per month are calculated on the total tokens for one period.'
                )}
              </p>
            </div>
          )}

          {/* Credit Cost Matrix Table */}
          <div className="max-w-4xl mx-auto bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 mb-20 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-[#F8FAFC]">
                  {v('Bảng quy đổi chi phí Credit cho mỗi lượt tạo Video', 'Credit cost per video generation')}
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {v(
                    'Mỗi video chỉ trừ credit khi tác vụ được kết xuất thành công. Lỗi hệ thống sẽ hoàn 100% credit tự động.',
                    'Credits are only deducted when a job renders successfully. System errors are refunded 100% automatically.'
                  )}
                </p>
              </div>
              <div className="shrink-0">
                <span className="inline-flex items-center gap-1.5 bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/30 text-xs px-3 py-1 rounded-full font-medium">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{v('Hoàn credit tự động khi lỗi', 'Automatic credit refund on errors')}</span>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#26324D] text-xs uppercase tracking-wider text-[#94A3B8]">
                    <th className="py-3 px-4 font-semibold">{v('Thời lượng video', 'Video length')}</th>
                    <th className="py-3 px-4 font-semibold">{v('Độ phân giải', 'Resolution')}</th>
                    <th className="py-3 px-4 font-semibold">{v('Tỉ lệ hỗ trợ', 'Aspect ratios')}</th>
                    <th className="py-3 px-4 font-semibold text-right">{v('Chi phí Credit', 'Credit cost')}</th>
                    <th className="py-3 px-4 font-semibold text-right">{v('Quy đổi ước tính', 'Estimated value')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2540] text-xs sm:text-sm">
                  {CREDIT_COST_MATRIX.map((item, idx) => (
                    <tr key={idx} className="hover:bg-[#1A2540]/50 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-[#F8FAFC]">
                        {durationText(item.duration, en)}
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
