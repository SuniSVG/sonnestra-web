import React from 'react';
import { pageSeo } from '@/lib/seo/pages';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('policies', await getLocale());
}

export default async function PoliciesPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const POLICIES = [
    {
      href: '/terms',
      title: v('Điều khoản dịch vụ', 'Terms of Service', '服务条款'),
      desc: v(
        'Tài khoản, credit, quy tắc sử dụng, quyền sở hữu nội dung và trách nhiệm.',
        'Accounts, credits, usage rules, content ownership and liability.',
        '账户、credit、使用规则、内容所有权及责任。'
      ),
    },
    {
      href: '/privacy',
      title: v('Chính sách bảo mật', 'Privacy Policy', '隐私政策'),
      desc: v(
        'Dữ liệu thu thập, mục đích xử lý, thời hạn lưu trữ và quyền của bạn.',
        'Data collected, purposes of processing, retention periods and your rights.',
        '收集的数据、处理目的、保存期限及你的权利。'
      ),
    },
    {
      href: '/refund',
      title: v('Chính sách hoàn tiền', 'Refund Policy', '退款政策'),
      desc: v(
        'Điều kiện hoàn credit, hoàn tiền VND, chuyển khoản sai và khiếu nại.',
        'Credit refund conditions, VND refunds, incorrect transfers and complaints.',
        'credit 退款条件、VND 退款、转账错误及投诉。'
      ),
    },
    {
      href: '/content-policy',
      title: v('Tiêu chuẩn nội dung & An toàn AI', 'Content & AI Safety Standards', '内容标准与 AI 安全'),
      desc: v(
        'Nội dung bị cấm, nội dung cần cẩn trọng, kiểm duyệt và xử lý vi phạm.',
        'Prohibited content, content requiring care, moderation and enforcement.',
        '禁止内容、需谨慎处理的内容、审核及违规处理。'
      ),
    },
    {
      href: '/ai-disclosure',
      title: v('Minh bạch nội dung do AI tạo', 'AI-Generated Content Disclosure', 'AI 生成内容披露'),
      desc: v(
        'Nhãn AI, nghĩa vụ khi đăng tải, giọng nói và khuôn mặt thật.',
        'AI labels, posting obligations, voices and real faces.',
        'AI 标签、发布义务、声音及真实人脸。'
      ),
    },
    {
      href: '/copyright',
      title: v('Bản quyền & gỡ nội dung', 'Copyright & Takedowns', '版权与内容下架'),
      desc: v(
        'Thông báo vi phạm bản quyền, phản đối, và tài khoản tái phạm.',
        'Copyright infringement notices, counter-notices and repeat infringers.',
        '版权侵权通知、反通知及屡犯账户。'
      ),
    },
    {
      href: '/cookies',
      title: v('Chính sách cookie', 'Cookie Policy', 'Cookie 政策'),
      desc: v(
        'Danh sách cookie và bộ nhớ trình duyệt, và cách thay đổi lựa chọn.',
        'Cookie and browser storage list, and how to change your choices.',
        'Cookie 及浏览器存储清单，以及如何更改你的选择。'
      ),
    },
    {
      href: '/security',
      title: v('Bảo mật hệ thống', 'System Security', '系统安全'),
      desc: v(
        'Xác thực, mã hóa, phân quyền dữ liệu và báo cáo lỗ hổng.',
        'Authentication, encryption, data access controls and vulnerability reporting.',
        '身份验证、加密、数据访问权限控制及漏洞报告。'
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full">
        <header className="max-w-3xl space-y-3">
          <span className="inline-block text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {v('Trung tâm chính sách', 'Policy center', '政策中心')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">{v('Chính sách & pháp lý', 'Policies & legal', '政策与法律')}</h1>
          <p className="text-sm leading-relaxed text-[#94A3B8]">
            {pick(locale, { en: (
              <>
                A summary of the documents that govern use of {BRAND.name}. When you sign up or buy credits, you agree to the related
                terms. We update these documents when the service changes and notify you in the app when a change is material.
              </>
            ), vi: (
              <>
                Tổng hợp các văn bản chi phối việc sử dụng {BRAND.name}. Khi bạn đăng ký hoặc mua credit, bạn đồng ý với các điều khoản
                liên quan. Chúng tôi cập nhật các văn bản này khi dịch vụ thay đổi và thông báo trong ứng dụng khi có thay đổi quan trọng.
              </>
            ), zh: (
              <>
                汇总约束 {BRAND.name} 使用的各项文件。当你注册或购买 credit 时，即表示你同意相关条款。服务变更时，我们会更新这些文件；
                如有重大变更，我们会在应用内通知你。
              </>
            ) })}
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
                <span className="mt-4 inline-block text-xs font-semibold text-[#FF9F1C]">{v('Xem chi tiết →', 'View details →', '查看详情 →')}</span>
              </Link>
            </li>
          ))}
        </ul>

        <section className="mt-12 rounded-2xl border border-[#26324D] bg-[#121B2E]/60 p-6 text-xs leading-relaxed text-[#94A3B8]">
          <p className="font-semibold text-[#CBD5E1]">{BRAND.companyName}</p>
          <p className="mt-1">{BRAND.address}</p>
          <p className="mt-1">
            {v('Email', 'Email', '邮箱')}: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>
            {' · '}{v('Hotline', 'Hotline', '热线')}: {BRAND.hotline}
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
