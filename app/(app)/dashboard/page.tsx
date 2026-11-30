'use client';
import { useLocalizePath } from '@/components/i18n/LocalizedLink';

import React, { useState, useEffect } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { formatVnd } from '@/config/pricing';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { Order, VideoJob } from '@/lib/types';
import {
  Coins,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Film,
  Play,
  RotateCcw,
  Download,
  Calendar,
  ExternalLink,
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const lp = useLocalizePath();
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const dateLocale = en ? 'en-US' : 'vi-VN';
  const [balance, setBalance] = useState<number>(100);
  const [orders, setOrders] = useState<Order[]>([]);
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [jobsRes, ordersRes] = await Promise.all([
        fetch('/api/jobs'),
        fetch('/api/orders'),
      ]);

      // Chưa đăng nhập: chuyển tới trang đăng nhập, sau đó quay lại dashboard
      if (jobsRes.status === 401) {
        router.replace(lp('/auth/login?next=/dashboard'));
        return;
      }

      if (jobsRes.ok) {
        const jobsData = await jobsRes.json();
        if (typeof jobsData.balance === 'number') setBalance(jobsData.balance);
        if (Array.isArray(jobsData.jobs)) setJobs(jobsData.jobs);
      }

      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        if (Array.isArray(ordersData.orders)) setOrders(ordersData.orders);
      }
    } catch (err) {
      console.warn('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const hasActiveJobs = jobs.some((j) => j.status === 'queued' || j.status === 'running');

  useEffect(() => {
    void fetchDashboardData();
    // Có tác vụ đang chạy: làm mới 8 giây; nhàn rỗi: 60 giây. Không làm mới khi tab ẩn.
    const interval = setInterval(() => {
      if (!document.hidden) void fetchDashboardData();
    }, hasActiveJobs ? 8000 : 60000);
    const onVisible = () => {
      if (!document.hidden) void fetchDashboardData();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasActiveJobs]);

  const getStatusBadge = (status: VideoJob['status']) => {
    switch (status) {
      case 'done':
        return (
          <span className="inline-flex items-center gap-1 bg-[#34D399]/15 text-[#34D399] px-2.5 py-0.5 rounded-full text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{v('Hoàn thành', 'Completed')}</span>
          </span>
        );
      case 'running':
        return (
          <span className="inline-flex items-center gap-1 bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-0.5 rounded-full text-xs font-semibold animate-pulse">
            <Clock className="w-3.5 h-3.5" />
            <span>{v('Đang tạo...', 'Generating...')}</span>
          </span>
        );
      case 'queued':
        return (
          <span className="inline-flex items-center gap-1 bg-[#94A3B8]/15 text-[#94A3B8] px-2.5 py-0.5 rounded-full text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>{v('Trong hàng đợi', 'In queue')}</span>
          </span>
        );
      case 'refunded':
        return (
          <span className="inline-flex items-center gap-1 bg-[#FBBF24]/15 text-[#FBBF24] px-2.5 py-0.5 rounded-full text-xs font-semibold">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{v('Đã hoàn credit', 'Credits refunded')}</span>
          </span>
        );
      case 'failed':
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-[#F87171]/15 text-[#F87171] px-2.5 py-0.5 rounded-full text-xs font-semibold">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{v('Lỗi', 'Failed')}</span>
          </span>
        );
    }
  };

  const getOrderStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'paid':
        return (
          <span className="bg-[#34D399]/15 text-[#34D399] text-xs px-2.5 py-0.5 rounded-full font-semibold">
            {v('Đã thanh toán', 'Paid')}
          </span>
        );
      case 'pending':
        return (
          <span className="bg-[#FF9F1C]/15 text-[#FF9F1C] text-xs px-2.5 py-0.5 rounded-full font-semibold">
            {v('Chờ thanh toán', 'Awaiting payment')}
          </span>
        );
      case 'expired':
        return (
          <span className="bg-[#94A3B8]/15 text-[#94A3B8] text-xs px-2.5 py-0.5 rounded-full font-semibold">
            {v('Hết hạn', 'Expired')}
          </span>
        );
      default:
        return (
          <span className="bg-[#F87171]/15 text-[#F87171] text-xs px-2.5 py-0.5 rounded-full font-semibold">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar currentCredits={balance} />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 w-full space-y-10">
        {/* Top Header & Balance Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Balance Card */}
          <div className="md:col-span-2 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF9F1C]/5 rounded-full blur-3xl pointer-events-none" />

            <div>
              <span className="text-xs uppercase tracking-widest text-[#94A3B8] font-bold">
                {v('Tài khoản khách hàng', 'Customer account')}
              </span>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl font-extrabold text-[#FF9F1C]">
                  {balance}
                </span>
                <span className="text-lg text-[#94A3B8] font-semibold">{v('Credits khả dụng', 'Available credits')}</span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-2 max-w-lg leading-relaxed">
                {en ? 'You can create about ' : 'Tạo được khoảng '}
                <strong className="text-[#F8FAFC]">
                  {en
                    ? `${Math.floor(balance / 10)} standard 5s videos`
                    : `${Math.floor(balance / 10)} video 5s tiêu chuẩn`}
                </strong>{' '}
                {en ? 'or ' : 'hoặc '}
                <strong className="text-[#F8FAFC]">
                  {en
                    ? `${Math.floor(balance / 15)} Full HD videos`
                    : `${Math.floor(balance / 15)} video Full HD`}
                </strong>
                {en ? '. Credits never expire.' : '. Credit không có hạn sử dụng.'}
              </p>
            </div>

            <div className="mt-6 pt-6 border-t border-[#1A2540] flex flex-wrap items-center gap-4">
              <Link
                href="/create"
                className="bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-6 py-2.5 rounded-full font-bold text-xs sm:text-sm transition-all shadow-md flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{v('Tạo video mới ngay', 'Create a new video now')}</span>
              </Link>
              <Link
                href="/pricing"
                className="bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] border border-[#26324D] px-5 py-2.5 rounded-full font-semibold text-xs sm:text-sm transition-colors flex items-center gap-2"
              >
                <Coins className="w-4 h-4 text-[#FF9F1C]" />
                <span>{v('Nạp thêm credit', 'Top up credits')}</span>
              </Link>
            </div>
          </div>

          {/* Quick Stats Summary */}
          <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 flex flex-col justify-between shadow-xl space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#94A3B8]">
              {v('Thống kê hoạt động', 'Activity summary')}
            </h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs bg-[#0B1220] p-3 rounded-xl border border-[#26324D]">
                <span className="text-[#94A3B8]">{v('Tổng số video đã tạo:', 'Total videos created:')}</span>
                <span className="font-bold text-[#F8FAFC]">{jobs.length}</span>
              </div>
              <div className="flex items-center justify-between text-xs bg-[#0B1220] p-3 rounded-xl border border-[#26324D]">
                <span className="text-[#94A3B8]">{v('Đơn nạp thành công:', 'Successful top-up orders:')}</span>
                <span className="font-bold text-[#34D399]">
                  {orders.filter((o) => o.status === 'paid').length}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs bg-[#0B1220] p-3 rounded-xl border border-[#26324D]">
                <span className="text-[#94A3B8]">{v('Đang trong hàng đợi:', 'Currently in queue:')}</span>
                <span className="font-bold text-[#FF9F1C]">
                  {jobs.filter((j) => j.status === 'queued' || j.status === 'running').length}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-[#94A3B8] border-t border-[#1A2540] pt-3 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
              <span>{v('Chế độ tự động hoàn credit hoạt động', 'Automatic credit refund is active')}</span>
            </div>
          </div>
        </div>

        {/* Recent Videos Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#F8FAFC]">{v('Video gần đây', 'Recent videos')}</h2>
              <p className="text-xs text-[#94A3B8]">
                {v(
                  'Xem lại các video bạn đã tạo, tải về tệp độ nét cao hoặc kiểm tra trạng thái tiến độ.',
                  'Review the videos you created, download high-quality files or check their progress.'
                )}
              </p>
            </div>
            <Link
              href="/create"
              className="text-xs font-semibold text-[#FF9F1C] hover:underline flex items-center gap-1"
            >
              <span>{v('+ Tạo video mới', '+ New video')}</span>
            </Link>
          </div>

          {jobs.length === 0 ? (
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#1A2540] text-[#94A3B8] flex items-center justify-center mx-auto">
                <Film className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-[#F8FAFC]">{v('Chưa có video nào được tạo', 'No videos created yet')}</h3>
              <p className="text-xs text-[#94A3B8] max-w-sm mx-auto">
                {v(
                  'Hãy nhập ý tưởng kịch bản đầu tiên của bạn để AI bắt đầu kết xuất video trong 60 giây.',
                  'Enter your first script idea and the AI will start rendering your video within 60 seconds.'
                )}
              </p>
              <Link
                href="/create"
                className="inline-flex items-center gap-2 bg-[#FF9F1C] text-[#0B1220] px-5 py-2.5 rounded-full font-bold text-xs"
              >
                <span>{v('Tạo video đầu tiên', 'Create your first video')}</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-[#121B2E] border border-[#26324D] rounded-2xl overflow-hidden hover:border-[#FF9F1C]/40 transition-colors flex flex-col justify-between"
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      {getStatusBadge(job.status)}
                      <span className="text-xs font-semibold text-[#FF9F1C]">
                        {job.credit_cost} credits
                      </span>
                    </div>

                    <p className="text-xs text-[#F8FAFC] font-medium line-clamp-3 leading-relaxed bg-[#0B1220] p-3 rounded-xl border border-[#26324D]/60 font-mono">
                      &ldquo;{job.prompt}&rdquo;
                    </p>

                    <div className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
                      <span>{v('Tỉ lệ:', 'Aspect ratio:')} {job.options.aspectRatio}</span>
                      <span>•</span>
                      <span>{job.options.duration}</span>
                      <span>•</span>
                      <span>{job.options.resolution}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-[#1A2540]/60 border-t border-[#1A2540] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[#94A3B8]">
                      {new Date(job.created_at).toLocaleDateString(dateLocale, {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>

                    <Link
                      href={`/jobs/${job.id}`}
                      className="flex items-center gap-1.5 text-[#FF9F1C] hover:text-[#FFB347] font-semibold"
                    >
                      <span>{v('Chi tiết tác vụ', 'Job details')}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Order History Section */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#F8FAFC]">{v('Lịch sử đơn nạp credit', 'Credit top-up history')}</h2>
            <p className="text-xs text-[#94A3B8]">
              {v(
                'Danh sách các đơn thanh toán chuyển khoản ngân hàng SePay đã thực hiện.',
                'List of bank transfer payments made through SePay.'
              )}
            </p>
          </div>

          <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl overflow-hidden shadow-xl">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#94A3B8]">
                {v('Chưa có đơn nạp credit nào.', 'No credit top-up orders yet.')}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#26324D] text-[11px] uppercase tracking-wider text-[#94A3B8] bg-[#0B1220]/60">
                      <th className="py-3.5 px-4 font-semibold">{v('Mã đơn hàng', 'Order code')}</th>
                      <th className="py-3.5 px-4 font-semibold">{v('Ngày tạo', 'Created')}</th>
                      <th className="py-3.5 px-4 font-semibold">{v('Số tiền (VND)', 'Amount (VND)')}</th>
                      <th className="py-3.5 px-4 font-semibold">{v('Credit nhận', 'Credits received')}</th>
                      <th className="py-3.5 px-4 font-semibold">{v('Trạng thái', 'Status')}</th>
                      <th className="py-3.5 px-4 font-semibold text-right">{v('Thao tác', 'Action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2540]">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#1A2540]/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#F8FAFC]">
                          {ord.code}
                        </td>
                        <td className="py-3 px-4 text-[#94A3B8]">
                          {new Date(ord.created_at).toLocaleDateString(dateLocale, {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#F8FAFC]">
                          {formatVnd(ord.amount_vnd)}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#FF9F1C]">
                          +{ord.credits} credits
                        </td>
                        <td className="py-3 px-4">
                          {getOrderStatusBadge(ord.status)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {ord.status === 'pending' ? (
                            <Link
                              href={`/checkout?order=${ord.id}`}
                              className="text-xs text-[#FF9F1C] hover:underline font-semibold"
                            >
                              {v('Tiếp tục thanh toán', 'Continue payment')}
                            </Link>
                          ) : (
                            <span className="text-xs text-[#64748B]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
