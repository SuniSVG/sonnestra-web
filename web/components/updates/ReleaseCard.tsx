'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { TAG_LABEL, type ReleaseNote, type UpdateTag } from '@/config/updates';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { pick } from '@/lib/i18n/pick';

/** Nhãn nhóm thay đổi bằng tiếng Anh; tiếng Việt lấy từ TAG_LABEL trong config. */
const TAG_LABEL_EN: Record<UpdateTag, string> = {
  new: 'New',
  improved: 'Improved',
  fix: 'Fixed',
};

/** Ba nhóm thay đổi, màu tiết chế: cam cho mới, xám cho cải thiện, xanh lá cho sửa lỗi */
const TAG_STYLE: Record<UpdateTag, string> = {
  new: 'bg-[#FFA51E]/12 text-[#FFA51E]',
  improved: 'bg-[#94A3B8]/12 text-[#CBD5E1]',
  fix: 'bg-[#34D399]/12 text-[#34D399]',
};

/** Một phiên bản trên timeline. Phiên bản mới nhất mở sẵn, các bản cũ thu gọn. */
export default function ReleaseCard({
  release,
  index,
  dateLabel,
}: {
  release: ReleaseNote;
  index: number;
  dateLabel: string;
}) {
  const locale = useLocale();
  const latest = index === 0;
  const [open, setOpen] = useState(latest);
  const panelId = `release-${release.version.replace(/[^a-zA-Z0-9-]/g, '')}`;

  return (
    <li
      className="relative pl-8 sm:pl-10 animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 65}ms` }}
    >
      <span
        aria-hidden="true"
        className={`absolute -left-[7px] top-6 w-3.5 h-3.5 rounded-full border-2 border-[#0B101A] ${
          latest ? 'bg-[#FFA51E]' : 'bg-[#475569]'
        }`}
      />
      <div className="rounded-xl border border-[#263449] bg-[#141D2B] transition-[transform,background-color,border-color] duration-200 hover:translate-x-[3px] hover:bg-[#192538] hover:border-[#33425E]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={panelId}
          className="w-full text-left p-5 flex items-start justify-between gap-4 rounded-xl focus-visible:outline-offset-[-2px]"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`text-[11px] font-bold tracking-wider px-2 py-0.5 rounded-md ${
                  latest ? 'bg-[#FFA51E] text-[#0B101A]' : 'bg-[#192538] text-[#CBD5E1]'
                }`}
              >
                {release.version}
              </span>
              <span className="text-xs text-[#94A3B8]">{dateLabel}</span>
              {latest && (
                <span className="text-[11px] font-semibold text-[#FFA51E]">{pick(locale, { en: 'Latest', vi: 'Mới nhất' })}</span>
              )}
            </div>
            <h2 className="mt-2.5 text-[22px] font-semibold leading-snug text-[#F1F5F9]">{pick(locale, { en: release.titleEn, vi: release.title })}</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {pick(locale, { en: `${release.items.length} changes`, vi: `${release.items.length} thay đổi` })}
            </p>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`w-5 h-5 mt-1 shrink-0 text-[#94A3B8] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </button>

        <div
          id={panelId}
          className="grid transition-[grid-template-rows] duration-300 ease-out"
          style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            <ul className="px-5 pb-5 pt-4 space-y-3 border-t border-[#263449]">
              {release.items.map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span
                    className={`shrink-0 mt-[3px] text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md ${TAG_STYLE[item.tag]}`}
                  >
                    {pick(locale, { en: TAG_LABEL_EN[item.tag], vi: TAG_LABEL[item.tag] })}
                  </span>
                  <span className="text-[15px] leading-[1.65] text-[#CBD5E1]">{pick(locale, { en: item.textEn, vi: item.text })}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </li>
  );
}
