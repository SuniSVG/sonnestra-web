import React from 'react';
import type { Metadata } from 'next';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import { getLocale } from '@/lib/i18n/server';
import { pageSeo } from '@/lib/seo/pages';
import { siteOrigin } from '@/lib/seo/site';
import { SERVICES, servicePath, type ServiceDef } from '@/lib/seo/services';
import type { Locale } from '@/lib/i18n/config';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('services', await getLocale());
}

const HUB: Record<Locale, { h1: string; intro: string; free: string; paid: string; more: string }> = {
  vi: {
    h1: 'Dịch vụ & công cụ AI',
    intro: 'Chọn dịch vụ bạn cần. Các công cụ miễn phí dùng được ngay, không cần đăng ký.',
    free: 'Miễn phí',
    paid: 'Tính phí theo credit',
    more: 'Xem chi tiết',
  },
  en: {
    h1: 'AI Services & Tools',
    intro: 'Pick the service you need. The free tools work right away, with no sign-up.',
    free: 'Free',
    paid: 'Pay per credit',
    more: 'Learn more',
  },
  zh: {
    h1: 'AI 服务与工具',
    intro: '选择您需要的服务。免费工具无需注册即可直接使用。',
    free: '免费',
    paid: '按 credit 付费',
    more: '了解详情',
  },
};

export default async function ServicesHubPage() {
  const locale = await getLocale();
  const t = HUB[locale];
  const crumb = locale === 'vi' ? 'Dịch vụ' : locale === 'zh' ? '服务' : 'Services';
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <Breadcrumbs items={[{ label: crumb, path: '/services' }]} origin={siteOrigin()} />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{t.h1}</h1>
        <p className="mt-3 text-[#CBD5E1] max-w-2xl">{t.intro}</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((svc: ServiceDef) => {
            const c = svc.copy[locale];
            return (
              <li key={svc.slug}>
                <Link href={servicePath(svc.slug)} className="glass block h-full rounded-2xl p-5 hover:border-[#FF9F1C]/60 transition-colors">
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${svc.free ? 'text-[#6EE7B7]' : 'text-[#FCD34D]'}`}>
                    {svc.free ? t.free : t.paid}
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-[#F8FAFC]">{c.h1}</h2>
                  <p className="mt-2 text-sm text-[#94A3B8]">{c.description}</p>
                  <span className="mt-3 inline-block text-sm text-[#FF9F1C]">{t.more} →</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
