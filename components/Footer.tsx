'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { ShieldCheck, Mail, Phone, MapPin } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { LocaleSwitch, useT } from '@/components/i18n/LocaleProvider';

export default function Footer() {
  const t = useT();
  const linkClass = 'hover:text-[#FF9F1C] transition-colors';

  return (
    <footer className="bg-[#0B1220] border-t border-[#26324D] text-[#94A3B8] text-sm mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" aria-label={t('footer.homeLabel', { name: BRAND.name })} className="inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-full.png" alt={BRAND.name} width={640} height={101} loading="lazy" className="h-10 w-auto" />
            </Link>
            <p className="text-xs leading-relaxed text-[#94A3B8]">{t('footer.tagline', { tagline: BRAND.tagline })}</p>
            <div className="flex items-center gap-2 text-xs text-[#34D399]">
              <ShieldCheck className="w-4 h-4" />
              <span>{t('footer.payment')}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC] uppercase tracking-wider">{t('footer.colServices')}</h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/create" className={linkClass}>{t('footer.linkCreate')}</Link>
              </li>
              <li>
                <Link href="/pricing" className={linkClass}>{t('footer.linkPricing')}</Link>
              </li>
              <li>
                <Link href="/dashboard" className={linkClass}>{t('footer.linkHistory')}</Link>
              </li>
              <li>
                <Link href="/#faq" className={linkClass}>{t('footer.linkFaq')}</Link>
              </li>
              <li>
                <Link href="/free-ai-video" className={linkClass}>{t('footer.linkFreeVideo')}</Link>
              </li>
              <li>
                <Link href="/tao-video-ai" className={linkClass}>{t('footer.linkTextVideo')}</Link>
              </li>
              <li>
                <Link href="/image-to-video-ai" className={linkClass}>{t('footer.linkImageVideo')}</Link>
              </li>
            </ul>
          </div>

          {/* Legal Pages */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC] uppercase tracking-wider">{t('footer.colLegal')}</h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/terms" className={linkClass}>{t('footer.linkTerms')}</Link>
              </li>
              <li>
                <Link href="/privacy" className={linkClass}>{t('footer.linkPrivacy')}</Link>
              </li>
              <li>
                <Link href="/refund" className={linkClass}>{t('footer.linkRefund')}</Link>
              </li>
              <li>
                <Link href="/security" className={linkClass}>{t('footer.linkSecurity')}</Link>
              </li>
              <li>
                <Link href="/content-policy" className={linkClass}>{t('footer.linkContent')}</Link>
              </li>
              <li>
                <Link href="/ai-disclosure" className={linkClass}>{t('footer.linkAi')}</Link>
              </li>
              <li>
                <Link href="/copyright" className={linkClass}>{t('footer.linkCopyright')}</Link>
              </li>
              <li>
                <Link href="/cookies" className={linkClass}>{t('footer.linkCookies')}</Link>
              </li>
              <li>
                <Link href="/policies" className={linkClass}>{t('footer.linkPolicies')}</Link>
              </li>
              <li>
                <Link href="/contact" className={linkClass}>{t('footer.linkContact')}</Link>
              </li>
            </ul>
          </div>

          {/* Contact & Company */}
          <div className="space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-[#F8FAFC] uppercase tracking-wider">{t('footer.colContact')}</h2>
            <p className="font-medium text-[#F8FAFC]">{BRAND.companyName}</p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#FF9F1C] shrink-0 mt-0.5" />
              <span>{BRAND.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#FF9F1C] shrink-0" />
              <span>{BRAND.supportEmail}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#FF9F1C] shrink-0" />
              <span>{t('footer.hours', { hotline: BRAND.hotline })}</span>
            </p>
          </div>
        </div>

        <div className="pt-8 border-t border-[#26324D] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <p>{t('footer.copyright', { name: BRAND.name, company: BRAND.companyName })}</p>
            <LocaleSwitch />
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span>{t('footer.bankTransfer')}</span>
            <span>•</span>
            <span>{t('footer.noFee')}</span>
            <span>•</span>
            <span>{t('footer.auto')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
