import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: `Trung tâm chính sách - ${BRAND.name}`,
  description: `Tổng hợp điều khoản, quyền riêng tư, hoàn tiền, nội dung, bản quyền, cookie và bảo mật của ${BRAND.name}.`,
};

const POLICIES = [
  { href: '/terms', title: 'Điều khoản dịch vụ', desc: 'Tài khoản, credit, quy tắc sử dụng, quyền sở hữu nội dung và trách nhiệm.' },
  { href: '/privacy', title: 'Chính sách bảo mật', desc: 'Dữ liệu thu thập, mục đích xử lý, thời hạn lưu trữ và quyền của bạn.' },
  { href: '/refund', title: 'Chính sách hoàn tiền', desc: 'Điều kiện hoàn credit, hoàn tiền VND, chuyển khoản sai và khiếu nại.' },
  { href: '/content-policy', title: 'Tiêu chuẩn nội dung & An toàn AI', desc: 'Nội dung bị cấm, nội dung cần cẩn trọng, kiểm duyệt và xử lý vi phạm.' },
  { href: '/ai-disclosure', title: 'Minh bạch nội dung do AI tạo', desc: 'Nhãn AI, nghĩa vụ khi đăng tải, giọng nói và khuôn mặt thật.' },
  { href: '/copyright', title: 'Bản quyền & gỡ nội dung', desc: 'Thông báo vi phạm bản quyền, phản đối, và tài khoản tái phạm.' },
  { href: '/cookies', title: 'Chính sách cookie', desc: 'Danh sách cookie và bộ nhớ trình duyệt, và cách thay đổi lựa chọn.' },
  { href: '/security', title: 'Bảo mật hệ thống', desc: 'Xác thực, mã hóa, phân quyền dữ liệu và báo cáo lỗ hổng.' },
  { href: '/contact', title: 'Liên hệ hỗ trợ', desc: `Gửi yêu cầu, khiếu nại hoặc câu hỏi tới ${BRAND.supportEmail}.` },
];

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full">
        <header className="max-w-3xl space-y-3">
          <span className="inline-block text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            Trung tâm chính sách
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">Chính sách & pháp lý</h1>
          <p className="text-sm leading-relaxed text-[#94A3B8]">
            Tổng hợp các văn bản chi phối việc sử dụng {BRAND.name}. Khi bạn đăng ký hoặc mua credit, bạn đồng ý với các điều khoản
            liên quan. Chúng tôi cập nhật các văn bản này khi dịch vụ thay đổi và thông báo trong ứng dụng khi có thay đổi quan trọng.
          </p>
        </header>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {POLICIES.map((p) => (
            <li key={p.href}>
              <Link
                href={p.href}
                className="block h-full rounded-2xl border border-[#26324D] bg-[#121B2E] p-5 hover:border-[#FF9F1C]/50 transition-colors"
              >
                <h2 className="text-base font-bold text-[#F8FAFC]">{p.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{p.desc}</p>
                <span className="mt-4 inline-block text-xs font-semibold text-[#FF9F1C]">Xem chi tiết →</span>
              </Link>
            </li>
          ))}
        </ul>

        <section className="mt-12 rounded-2xl border border-[#26324D] bg-[#121B2E]/60 p-6 text-xs leading-relaxed text-[#94A3B8]">
          <p className="font-semibold text-[#CBD5E1]">{BRAND.companyName}</p>
          <p className="mt-1">{BRAND.address}</p>
          <p className="mt-1">
            Email: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>
            {' · '}Hotline: {BRAND.hotline}
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
