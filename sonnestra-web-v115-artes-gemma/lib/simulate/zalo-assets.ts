'use client';

import type { StaticImageData } from 'next/image';
import avatarChoDev from '@/lib/simulate/assets/avatar_cho_dev_1796875826182.jpg';
import avatarCatMeme from '@/lib/simulate/assets/avatar_cat_meme_1796875826354.jpg';
import avatarDuckMeme from '@/lib/simulate/assets/avatar_duck_meme_1796875824644.jpg';
import avatarUserMinh from '@/lib/simulate/assets/avatar_user_minh_1796875825241.jpg';
import avatarUserLinh from '@/lib/simulate/assets/avatar_user_linh_1796875827462.jpg';
import type { AvatarKey, ReactionKey } from './zalo-types';

export const AVATAR_IMAGES: Partial<Record<AvatarKey, StaticImageData>> = {
  cho_dev: avatarChoDev,
  cat_meme: avatarCatMeme,
  duck_meme: avatarDuckMeme,
  minh_tuan: avatarUserMinh,
  ngoc_linh: avatarUserLinh,
};

export const AVATAR_FALLBACKS: Record<
  AvatarKey,
  { initials: string; bg: string; fg: string }
> = {
  cho_dev: { initials: 'CĐ', bg: 'from-[#0068ff] to-[#00b4d8]', fg: 'text-white' },
  cat_meme: { initials: 'HQ', bg: 'from-[#334155] to-[#1e293b]', fg: 'text-white' },
  duck_meme: { initials: 'TP', bg: 'from-[#16a34a] to-[#15803d]', fg: 'text-white' },
  minh_tuan: { initials: 'MT', bg: 'from-[#0284c7] to-[#0369a1]', fg: 'text-white' },
  ngoc_linh: { initials: 'NL', bg: 'from-[#db2777] to-[#be185d]', fg: 'text-white' },
  me: { initials: 'B', bg: 'from-[#0068ff] to-[#004ec4]', fg: 'text-white' },
  cloud: { initials: 'CL', bg: 'from-[#0ea5e9] to-[#0284c7]', fg: 'text-white' },
  frontend_group: { initials: 'FE', bg: 'from-[#4f46e5] to-[#4338ca]', fg: 'text-white' },
  nextjs_community: { initials: 'NX', bg: 'from-[#0f172a] to-[#334155]', fg: 'text-white' },
  football_group: { initials: 'FC', bg: 'from-[#059669] to-[#047857]', fg: 'text-white' },
  duc_qtv: { initials: 'ĐQ', bg: 'from-[#d97706] to-[#b45309]', fg: 'text-white' },
  khanh_vy: { initials: 'KV', bg: 'from-[#9333ea] to-[#7e22ce]', fg: 'text-white' },
  hoang_nam: { initials: 'HN', bg: 'from-[#0d9488] to-[#0f766e]', fg: 'text-white' },
};

export const REACTION_META: Record<
  ReactionKey,
  { emoji: string; label: string }
> = {
  like: { emoji: '👍', label: 'Thích' },
  love: { emoji: '❤️', label: 'Yêu thích' },
  haha: { emoji: '😂', label: 'Haha' },
  wow: { emoji: '😮', label: 'Wow' },
  sad: { emoji: '😢', label: 'Buồn' },
  angry: { emoji: '😡', label: 'Phẫn nộ' },
};

export interface ZaloSticker {
  id: string;
  label: string;
  emoji: string;
  caption: string;
  accentBg: string;
}

export const ZALO_STICKERS: ZaloSticker[] = [
  { id: 'stk_ok', label: 'Ok luôn', emoji: '👌', caption: 'OK NHA!', accentBg: 'bg-sky-50 dark:bg-sky-950/60' },
  { id: 'stk_haha', label: 'Cười xỉu', emoji: '🤣', caption: 'CƯỜI XỈU', accentBg: 'bg-amber-50 dark:bg-amber-950/60' },
  { id: 'stk_ren', label: 'Rén ngang', emoji: '🥶', caption: 'RÉN THẬT NÍ', accentBg: 'bg-cyan-50 dark:bg-cyan-950/60' },
  { id: 'stk_love', label: 'Thả tim', emoji: '🥰', caption: 'MÃI YÊU', accentBg: 'bg-rose-50 dark:bg-rose-950/60' },
  { id: 'stk_coffee', label: 'Cà phê', emoji: '☕', caption: 'LÀM LY CF', accentBg: 'bg-orange-50 dark:bg-orange-950/60' },
  { id: 'stk_bug', label: 'Fix bug', emoji: '💻', caption: 'FIX BUG ĐÊM', accentBg: 'bg-indigo-50 dark:bg-indigo-950/60' },
  { id: 'stk_clap', label: 'Đỉnh nóc', emoji: '🔥', caption: 'ĐỈNH NÓC', accentBg: 'bg-red-50 dark:bg-red-950/60' },
  { id: 'stk_sleep', label: 'Đi ngủ', emoji: '😴', caption: 'NGỦ THÔI', accentBg: 'bg-slate-100 dark:bg-slate-800' },
];

export const QUICK_EMOJIS = [
  '😀', '😂', '🤣', '🥹', '😍', '😎', '🤔', '😅',
  '😭', '😤', '🔥', '💯', '👍', '👏', '🙏', '❤️',
  '🎉', '☕', '💻', '🚀', '✅', '👀', '🫶', '✨',
];

export const QUICK_REPLIES = [
  'Ok bạn nhé 👍',
  'Đợi mình check lại một chút nha',
  'Chốt đơn nhé ae!',
  'Để mình gửi file qua cho',
  'Haha nghe rén thật sự :)))',
  'Cảm ơn bạn nhiều nhé!',
];

const RAW_IMAGE_FILENAME_RE =
  /^[^\s/\\]+\.(png|jpe?g|webp|gif|bmp|svg|avif|heic)$/i;

export function sanitizeImageCaption(caption?: string): string | undefined {
  if (!caption) return undefined;
  const trimmed = caption.trim();
  if (!trimmed || RAW_IMAGE_FILENAME_RE.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}
