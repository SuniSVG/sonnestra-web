import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { BRAND } from '@/config/brand';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Chính sách Bảo mật - ${BRAND.name}`,
  description: 'Chính sách bảo mật thông tin và dữ liệu cá nhân tại SONNESTRA.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full space-y-8">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            Bảo vệ dữ liệu
          </span>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC] mt-3">
            Chính sách Bảo mật Thông tin
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">Cập nhật lần cuối: Tháng 11 năm 2026</p>
        </div>

        <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[#94A3B8]">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">1. Thu thập Thông tin Cá nhân</h2>
            <p>
              Chúng tôi chỉ thu thập các thông tin cần thiết phục vụ vận hành: địa chỉ email để đăng nhập (liên kết gửi qua email), lịch sử giao dịch chuyển khoản ngân hàng qua SePay, câu lệnh mô tả (prompt) và hình ảnh tải lên để tạo video.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Cam kết bảo vệ dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP của Chính phủ Việt Nam].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">2. Lưu trữ và Bảo vệ File Video</h2>
            <p>
              Video của bạn được lưu trữ an toàn trực tiếp trên máy chủ VPS riêng biệt với mã hóa và kiểm soát quyền truy cập nghiêm ngặt. Đường dẫn tải về là liên kết có chữ ký bảo mật xác thực (signed URL) hết hạn tự động sau 10 phút.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">3. Chia sẻ Dữ liệu cho Bên thứ ba</h2>
            <p>
              {BRAND.name} không bán hoặc cho thuê dữ liệu cá nhân của người dùng. Dữ liệu chỉ được chuyển tiếp đến các đối tác kỹ thuật cần thiết để hoàn tất dịch vụ: SePay (xác thực giao dịch ngân hàng) và cụm GPU AI (kết xuất video).
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Thông tin đơn vị lưu trữ dữ liệu tại Việt Nam nếu có yêu cầu lưu trữ nội địa].
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
