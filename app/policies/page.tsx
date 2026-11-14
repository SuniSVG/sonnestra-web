import React from 'react';
import { withSeo } from '@/lib/seo/meta';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getLocale } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    title: en ? `Policy center - ${BRAND.name}` : `Trung tâm chính sách - ${BRAND.name}`,
    description: en
      ? `Summary of the terms, privacy, refund, content, copyright, cookie and security policies of ${BRAND.name}.`
      : `Tổng hợp điều khoản, quyền riêng tư, hoàn tiền, nội dung, bản quyền, cookie và bảo mật của ${BRAND.name}.`,
  }, '/policies', en);
}

export default async function PoliciesPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const POLICIES = [
    {
      href: '/terms',
      title: v('Điều khoản dịch vụ', 'Terms of Service'),
      desc: v(
        'Tài khoản, credit, quy tắc sử dụng, quyền sở hữu nội dung và trách nhiệm.',
        'Accounts, credits, usage rules, content ownership and liability.'
      ),
    },
    {
      href: '/privacy',
      title: v('Chính sách bảo mật', 'Privacy Policy'),
      desc: v(
        'Dữ liệu thu thập, mục đích xử lý, thời hạn lưu trữ và quyền của bạn.',
        'Data collected, purposes of processing, retention periods and your rights.'
      ),
    },
    {
      href: '/refund',
      title: v('Chính sách hoàn tiền', 'Refund Policy'),
      desc: v(
        'Điều kiện hoàn credit, hoàn tiền VND, chuyển khoản sai và khiếu nại.',
        'Credit refund conditions, VND refunds, incorrect transfers and complaints.'
      ),
    },
    {
      href: '/content-policy',
      title: v('Tiêu chuẩn nội dung & An toàn AI', 'Content & AI Safety Standards'),
      desc: v(
        'Nội dung bị cấm, nội dung cần cẩn trọng, kiểm duyệt và xử lý vi phạm.',
        'Prohibited content, content requiring care, moderation and enforcement.'
      ),
    },
    {
      href: '/ai-disclosure',
      title: v('Minh bạch nội dung do AI tạo', 'AI-Generated Content Disclosure'),
      desc: v(
        'Nhãn AI, nghĩa vụ khi đăng tải, giọng nói và khuôn mặt thật.',
        'AI labels, posting obligations, voices and real faces.'
      ),
    },
    {
      href: '/copyright',
      title: v('Bản quyền & gỡ nội dung', 'Copyright & Takedowns'),
      desc: v(
        'Thông báo vi phạm bản quyền, phản đối, và tài khoản tái phạm.',
        'Copyright infringement notices, counter-notices and repeat infringers.'
      ),
    },
    {
      href: '/cookies',
      title: v('Chính sách cookie', 'Cookie Policy'),
      desc: v(
        'Danh sách cookie và bộ nhớ trình duyệt, và cách thay đổi lựa chọn.',
        'Cookie and browser storage list, and how to change your choices.'
      ),
    },
    {
      href: '/security',
      title: v('Bảo mật hệ thống', 'System Security'),
      desc: v(
        'Xác thực, mã hóa, phân quyền dữ liệu và báo cáo lỗ hổng.',
        'Authentication, encryption, data access controls and vulnerability reporting.'
      ),
    },
    {
      href: '/contact',
      title: v('Liên hệ hỗ trợ', 'Contact Support'),
      desc: en
        ? `Send requests, complaints or questions to ${BRAND.supportEmail}.`
        : `Gửi yêu cầu, khiếu nại hoặc câu hỏi tới ${BRAND.supportEmail}.`,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full">
        <header className="max-w-3xl space-y-3">
          <span className="inline-block text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {v('Trung tâm chính sách', 'Policy center')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">{v('Chính sách & pháp lý', 'Policies & legal')}</h1>
          <p className="text-sm leading-relaxed text-[#94A3B8]">
            {en ? (
              <>
                A summary of the documents that govern use of {BRAND.name}. When you sign up or buy credits, you agree to the related
                terms. We update these documents when the service changes and notify you in the app when a change is material.
              </>
            ) : (
              <>
                Tổng hợp các văn bản chi phối việc sử dụng {BRAND.name}. Khi bạn đăng ký hoặc mua credit, bạn đồng ý với các điều khoản
                liên quan. Chúng tôi cập nhật các văn bản này khi dịch vụ thay đổi và thông báo trong ứng dụng khi có thay đổi quan trọng.
              </>
            )}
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
                <span className="mt-4 inline-block text-xs font-semibold text-[#FF9F1C]">{v('Xem chi tiết →', 'View details →')}</span>
              </Link>
            </li>
          ))}
        </ul>

        <section className="mt-12 rounded-2xl border border-[#26324D] bg-[#121B2E]/60 p-6 text-xs leading-relaxed text-[#94A3B8]">
          <p className="font-semibold text-[#CBD5E1]">{BRAND.companyName}</p>
          <p className="mt-1">{BRAND.address}</p>
          <p className="mt-1">
            Email: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>
            {' · '}{v('Hotline', 'Hotline')}: {BRAND.hotline}
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
