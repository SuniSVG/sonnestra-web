import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { BRAND } from '@/config/brand';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Tiêu chuẩn Nội dung AI - ${BRAND.name}`,
  description: 'Quy tắc và tiêu chuẩn đạo đức nội dung tạo bởi trí tuệ nhân tạo tại SONNESTRA.',
};

export default function ContentPolicyPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full space-y-8">
        <div>
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            Tiêu chuẩn cộng đồng
          </span>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC] mt-3">
            Tiêu chuẩn Nội dung & An toàn AI
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">Cập nhật lần cuối: Tháng 11 năm 2026</p>
        </div>

        <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[#94A3B8]">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">1. Các Nội dung Bị Cấm Tuyệt đối</h2>
            <p>
              Người dùng không được sử dụng {BRAND.name} để tạo các nội dung:
            </p>
            <ul className="list-disc list-inside space-y-1 pl-2 text-xs">
              <li>Hình ảnh bạo lực, khủng bố, kích động thù hằn sắc tộc hoặc tôn giáo.</li>
              <li>Nội dung khiêu dâm, đồi trụy hoặc xâm phạm trẻ em.</li>
              <li>Tạo video giả mạo deepfake danh tính cá nhân nhằm mục đích lừa đảo, xúc phạm danh dự hoặc tống tiền.</li>
              <li>Tuyên truyền thông tin sai lệch chống phá pháp luật Việt Nam.</li>
            </ul>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Quy trình phối hợp báo cáo cơ quan an ninh mạng khi phát hiện hành vi vi phạm nghiêm trọng].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#F8FAFC]">2. Cơ chế Kiểm duyệt Tự động và Xử lý Vi phạm</h2>
            <p>
              Mọi câu lệnh (prompt) và hình ảnh tải lên đều trải qua bộ lọc an toàn AI đa tầng trước khi đưa vào hàng đợi GPU. Nếu phát hiện vi phạm, tác vụ sẽ bị chặn và tài khoản có thể bị khóa vĩnh viễn không hoàn lại credit.
            </p>
            <p className="italic text-xs text-[#64748B]">
              [Nội dung cần bổ sung bởi chủ sở hữu: Quy định chi tiết về các cấp độ cảnh cáo tài khoản].
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
