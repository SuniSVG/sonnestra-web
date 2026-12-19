'use client';

import Image from 'next/image';
import { Cloud } from 'lucide-react';
import { AVATAR_FALLBACKS, AVATAR_IMAGES } from '@/lib/simulate/zalo-assets';
import type { AvatarKey } from '@/lib/simulate/zalo-types';

interface AvatarProps {
  avatarKey: AvatarKey;
  customUrl?: string;
  name: string;
  size?: number;
  online?: boolean;
  className?: string;
}

export function Avatar({
  avatarKey,
  customUrl,
  name,
  size = 40,
  online = false,
  className = '',
}: AvatarProps) {
  const staticImg = AVATAR_IMAGES[avatarKey];
  const fallback = AVATAR_FALLBACKS[avatarKey] ?? AVATAR_FALLBACKS.me;
  const trimmedName = name.trim();
  const dynamicInitials = trimmedName
    ? trimmedName
        .split(/\s+/)
        .slice(-2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('')
    : fallback.initials;

  return (
    <div
      className={`relative shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {customUrl ? (
        <div className="w-full h-full rounded-full overflow-hidden border border-black/8 dark:border-white/10 bg-slate-100 dark:bg-slate-800">
          <Image
            src={customUrl}
            alt={name}
            width={size}
            height={size}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : avatarKey === 'cloud' ? (
        <div className="w-full h-full rounded-full bg-gradient-to-br from-[#0088ff] to-[#005ae0] flex items-center justify-center text-white shadow-xs border border-white/30">
          <Cloud className="w-[52%] h-[52%]" strokeWidth={2.2} />
        </div>
      ) : staticImg ? (
        <div className="w-full h-full rounded-full overflow-hidden border border-black/8 dark:border-white/10 bg-slate-100 dark:bg-slate-800">
          <Image
            src={staticImg}
            alt={name}
            width={size}
            height={size}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <div
          className={`w-full h-full rounded-full bg-gradient-to-br ${fallback.bg} ${fallback.fg} flex items-center justify-center font-semibold border border-black/8 dark:border-white/10`}
          style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}
        >
          {dynamicInitials}
        </div>
      )}

      {online && (
        <span
          aria-label="Đang hoạt động"
          className="absolute bottom-0 right-0 block w-2.5 h-2.5 rounded-full bg-[#16a34a] ring-2 ring-white dark:ring-slate-900"
        />
      )}
    </div>
  );
}
