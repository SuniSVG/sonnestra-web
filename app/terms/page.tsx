import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { BRAND } from '@/config/brand';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Điều khoản Dịch vụ - ${BRAND.name}`,
  description: 'Điều khoản sử dụng và quy định dịch vụ tạo video AI SONNESTRA.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full space-y-8">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            Văn bản pháp lý
          </span>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC] mt-3">
            Điều khoản Dịch vụ ({BRAND.name})
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">Cập nhật lần cuối: Tháng 11 năm 2026</p>
        </div>

        <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[#94A3B8]">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">1. Giới thiệu và Phạm vi Áp dụng</h2>
            <p>
              Chào mừng bạn đến với {BRAND.name}. Bằng việc truy cập hoặc sử dụng dịch vụ của chúng tôi, bạn xác nhận rằng bạn đã đọc, hiểu và đồng ý bị ràng buộc bởi các điều khoản này.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Thông tin số giấy phép kinh doanh, cơ quan cấp, ngày cấp giấy chứng nhận đăng ký doanh nghiệp].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">2. Cơ chế Mua và Sử dụng Credit</h2>
            <p>
              Credit là đơn vị thanh toán nội bộ để kết xuất video AI trên hệ thống {BRAND.name}. Credit được mua thông qua hình thức chuyển khoản ngân hàng qua cổng SePay và không có hạn sử dụng trừ khi tài khoản bị chấm dứt do vi phạm chính sách.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Quy định chi tiết về chuyển nhượng credit giữa các tài khoản và chính sách đóng băng tài khoản không hoạt động].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">3. Quyền Sở hữu Trí tuệ và Bản quyền Video</h2>
            <p>
              Khách hàng sở hữu toàn bộ quyền thương mại đối với video được kết xuất thành công từ tài khoản của mình, phù hợp với các điều khoản của nhà cung cấp mô hình AI nền tảng và pháp luật Việt Nam.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Điều khoản phân định trách nhiệm bản quyền nếu khách hàng tải lên hình ảnh có chứa nhãn hiệu của bên thứ ba không có ủy quyền].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">4. Giới hạn Trách nhiệm</h2>
            <p>
              Dịch vụ được cung cấp trên nguyên tắc &ldquo;nguyên trạng&rdquo; (as-is). {BRAND.name} không cam kết video tạo ra sẽ phù hợp với mọi thị hiếu hay chiến dịch quảng cáo cụ thể của người dùng.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Mức bồi thường tối đa trong trường hợp phát sinh tranh chấp pháp lý].
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
