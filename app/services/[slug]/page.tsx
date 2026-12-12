import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import { getLocale } from '@/lib/i18n/server';
import { withSeo } from '@/lib/seo/meta';
import { siteOrigin } from '@/lib/seo/site';
import { jsonLdString } from '@/lib/seo/json-ld';
import { getService, serviceFaqJsonLd, serviceJsonLd, SERVICES, servicePath, type ServiceDef } from '@/lib/seo/services';
import { BRAND } from '@/config/brand';

type Params = Promise<{ slug: string }>;

const LABELS = {
  vi: { services: 'Dịch vụ', start: 'Dùng ngay', allServices: 'Xem tất cả dịch vụ', steps: 'Cách sử dụng', faq: 'Câu hỏi thường gặp', related: 'Dịch vụ liên quan', free: 'Miễn phí' },
  en: { services: 'Services', start: 'Try it now', allServices: 'View all services', steps: 'How to use it', faq: 'Frequently asked questions', related: 'Related services', free: 'Free' },
  zh: { services: '服务', start: '立即使用', allServices: '查看全部服务', steps: '使用步骤', faq: '常见问题', related: '相关服务', free: '免费' },
} as const;

export const dynamicParams = false;

export async function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const svc = getService(slug);
  if (!svc) return { robots: { index: false, follow: false } };
  const locale = await getLocale();
  const c = svc.copy[locale];
  return withSeo(
    {
      title: c.title,
      description: c.description,
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
      },
    },
    servicePath(slug),
    locale
  );
}

export default async function ServicePage({ params }: { params: Params }) {
  const { slug } = await params;
  const svc: ServiceDef | undefined = getService(slug);
  if (!svc) notFound();
  const locale = await getLocale();
  const c = svc.copy[locale];
  const L = LABELS[locale];
  const origin = siteOrigin();
  const others = svc.related.map((r) => getService(r)).filter((x): x is ServiceDef => Boolean(x));
  const faqLd = serviceFaqJsonLd(slug, locale);
  const appLd = serviceJsonLd(slug, locale, origin);

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <Breadcrumbs items={[{ label: L.services, path: '/services' }, { label: c.h1, path: servicePath(slug) }]} origin={origin} />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <header>
          {svc.free && (
            <span className="inline-block rounded-full bg-[#6EE7B7]/15 px-3 py-1 text-xs font-semibold text-[#6EE7B7]">{L.free}</span>
          )}
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">{c.h1}</h1>
          <p className="mt-4 text-lg text-[#CBD5E1]">{c.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={svc.target} className="inline-flex items-center rounded-full bg-[#FF9F1C] px-6 py-3 text-sm font-bold text-[#0B1220] hover:bg-[#FFB347] transition-colors">
              {L.start}
            </Link>
            <Link href="/services" className="inline-flex items-center rounded-full border border-[#26324D] px-5 py-3 text-sm text-[#CBD5E1] hover:text-[#F8FAFC]">
              {L.allServices}
            </Link>
          </div>
        </header>

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {c.benefits.map((b, i) => (
            <div key={i} className="glass rounded-2xl p-5 text-sm text-[#CBD5E1]">{b}</div>
          ))}
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold">{L.steps}</h2>
          <ol className="mt-4 space-y-3 list-decimal list-inside text-[#CBD5E1]">
            {c.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold">{L.faq}</h2>
          <dl className="mt-4 space-y-5">
            {c.faqs.map((f, i) => (
              <div key={i}>
                <dt className="font-semibold text-[#F8FAFC]">{f.q}</dt>
                <dd className="mt-1 text-[#CBD5E1]">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        {others.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold">{L.related}</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={servicePath(o.slug)} className="block rounded-xl border border-[#26324D] p-4 text-sm font-medium text-[#F8FAFC] hover:border-[#FF9F1C]/60">
                    {o.copy[locale].h1}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-10 text-xs text-[#64748B]">{BRAND.name}</p>
      </main>
      <Footer />
      {appLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(appLd) }} />}
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqLd) }} />}
    </div>
  );
}
