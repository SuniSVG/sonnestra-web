'use client';

import React from 'react';
import Link from 'next/link';
import { Film, Image as ImageIcon } from 'lucide-react';

interface CreateModeSwitchProps {
  active: 'video' | 'image';
}

const MODES = [
  { key: 'video', href: '/create/free', label: 'Tạo video', Icon: Film },
  { key: 'image', href: '/create/free/image', label: 'Tạo ảnh', Icon: ImageIcon },
] as const;

/** Hai nút chuyển đổi giữa tạo video và tạo ảnh trong phần miễn phí */
export default function CreateModeSwitch({ active }: CreateModeSwitchProps) {
  return (
    <div role="tablist" aria-label="Chọn loại nội dung" className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#111B2E] border border-white/10 p-1.5">
      {MODES.map(({ key, href, label, Icon }) => {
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
            <span>{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
