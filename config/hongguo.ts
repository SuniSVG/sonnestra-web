import type { LocalizedValue } from '@/lib/i18n/pick';

/**
 * Các danh sách trên trang /hongguo. Chỉ liệt kê thông tin phim (tên, mô tả, số tập, điểm)
 * và dẫn tới trang chính thức của Hồng Quả. Không có video, không có nút tải.
 *
 * kind = 'home'     : đề xuất trên trang chủ hongguoduanju.com (không cần slug)
 * kind = 'category' : thể loại, slug lấy từ đường dẫn hongguoduanju.com/category/<slug>
 * kind = 'rank'     : bảng xếp hạng, slug lấy từ hongguoduanju.com/rank/<slug>
 * Thêm mục mới bằng cách bổ sung một dòng; slug cần kiểm tra trên trang chính thức trước khi deploy.
 */
export interface HongguoSection {
  kind: 'home' | 'category' | 'rank';
  slug?: string;
  title: LocalizedValue<string>;
}

export const HONGGUO_SECTIONS: HongguoSection[] = [
  {
    kind: 'home',
    title: {
      vi: 'Đề xuất trên trang chủ',
      en: 'Featured on the home page',
      zh: '首页推荐',
    },
  },
];

export const HONGGUO_SITE = 'https://hongguoduanju.com';
export const HONGGUO_SECTION_LIMIT = 24;
