import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { BRAND } from '@/config/brand';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Chính sách Hoàn tiền & Bảo lưu Credit - ${BRAND.name}`,
  description: 'Chính sách hoàn credit tự động khi lỗi kỹ thuật và quy định hoàn tiền tại SONNESTRA.',
};

export default function RefundPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full space-y-8">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            Quyền lợi khách hàng
          </span>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC] mt-3">
            Chính sách Hoàn tiền & Bảo lưu Credit
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">Cập nhật lần cuối: Tháng 11 năm 2026</p>
        </div>

        <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[#94A3B8]">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">1. Cơ chế Hoàn Credit Tự động khi Tạo Video Thất Bại</h2>
            <p>
              Nếu tác vụ tạo video gặp lỗi kỹ thuật trong quá trình xử lý GPU hoặc bị quá thời gian chờ (timeout), hệ thống của chúng tôi sẽ tự động kích hoạt hoàn 100% số credit đã trừ của tác vụ đó trở lại tài khoản của bạn.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">2. Quy định Hoàn tiền VND vào Tài khoản Ngân hàng</h2>
            <p>
              Đối với các gói credit đã mua nhưng chưa sử dụng, khách hàng có thể yêu cầu hoàn tiền về tài khoản ngân hàng trong vòng 07 ngày kể từ ngày thanh toán đơn hàng.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Mức phí xử lý ngân hàng hoặc phí cổng thanh toán khấu trừ khi thực hiện lệnh hoàn tiền VND].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">3. Quy trình Khiếu nại và Hỗ trợ</h2>
            <p>
              Khi phát hiện sự cố chất lượng hoặc lỗi trừ credit không chính xác, khách hàng có thể nhấn nút &ldquo;Báo lỗi&rdquo; tại trang chi tiết video hoặc gửi email tới {BRAND.supportEmail} kèm mã đơn hàng / mã tác vụ để được hỗ trợ trong vòng 24 giờ làm việc.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Thời hạn cam kết xử lý hoàn tiền vào tài khoản ngân hàng của khách (ví dụ từ 3 - 5 ngày làm việc)].
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
