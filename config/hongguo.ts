import type { LocalizedValue } from '@/lib/i18n/pick';

/**
 * Các mục trên trang /hongguo. Mỗi mục là một thể loại (category) hoặc bảng xếp hạng (rank).
 * Slug lấy từ chính app VidHoa đang chạy được: /category/<slug> và /rank/<slug> trên hongguoduanju.com.
 * Chỉ liệt kê thông tin phim và dẫn sang trang chính thức; không có video.
 */
export interface HongguoSection {
  kind: 'category' | 'rank';
  slug: string;
  title: LocalizedValue<string>;
}

export const HONGGUO_SECTIONS: HongguoSection[] = [
  { kind: 'rank', slug: 'hot-real-drama', title: { vi: 'Hot người đóng', en: 'Hot live-action', zh: '热播真人剧' } },
  { kind: 'rank', slug: 'hot-comic-drama', title: { vi: 'Hot hoạt hình', en: 'Hot animation', zh: '热播漫剧' } },
  { kind: 'rank', slug: 'hot-ai-drama', title: { vi: 'Hot AI', en: 'Hot AI', zh: '热播AI剧' } },
  { kind: 'rank', slug: 'hot-drama', title: { vi: 'Hot tổng hợp', en: 'Hot overall', zh: '热播综合' } },
  { kind: 'category', slug: 'real-drama', title: { vi: 'Phim người đóng', en: 'Live-action', zh: '真人剧' } },
  { kind: 'category', slug: 'comic-drama', title: { vi: 'Hoạt hình', en: 'Animation', zh: '漫剧' } },
  { kind: 'category', slug: 'ai-drama', title: { vi: 'Phim AI', en: 'AI dramas', zh: 'AI剧' } },
];

export const HONGGUO_SITE = 'https://hongguoduanju.com';
/** Số trang tối đa lấy cho mỗi mục. Mỗi trang khoảng 20-24 phim. */
export const HONGGUO_MAX_PAGES = 4;
