'use client';

import React from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { Film, Image as ImageIcon } from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

interface CreateModeSwitchProps {
  active: 'video' | 'image';
}

const MODES = [
  { key: 'video', href: '/create/free', label: 'Tạo video', labelEn: 'Create video', Icon: Film },
  { key: 'image', href: '/create/free/image', label: 'Tạo ảnh', labelEn: 'Create image', Icon: ImageIcon },
] as const;

/** Hai nút chuyển đổi giữa tạo video và tạo ảnh trong phần miễn phí */
export default function CreateModeSwitch({ active }: CreateModeSwitchProps) {
  const locale = useLocale();
  return (
    <div role="tablist" aria-label={pick(locale, { en: 'Choose content type', vi: 'Chọn loại nội dung' })} className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#111B2E] border border-white/10 p-1.5">
      {MODES.map(({ key, href, label, labelEn, Icon }) => {
        const isActive = key === active;
        return (
          <Link
            key={key}
            href={href}
            role="tab"
            aria-selected={isActive}
            aria-current={isActive ? 'page' : undefined}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
              isActive
                ? 'bg-[#FF9F1C] text-[#0B1220] shadow'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{pick(locale, { en: labelEn, vi: label })}</span>
          </Link>
        );
      })}
    </div>
  );
}
