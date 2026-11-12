/**
 * Số liệu hiển thị ở thanh tin cậy trên trang chủ.
 *
 * QUAN TRỌNG: chỉ điền số đã kiểm chứng được (lấy từ database hoặc báo cáo nội bộ).
 * Đặt value = null để ẩn một ô. Không đưa số ước lượng hay logo đối tác
 * nếu chưa có hợp đồng/quyền sử dụng thương hiệu.
 */
export const HOME_STATS: Array<{ value: string | null; label: string }> = [
  { value: null, label: 'Người dùng' },
  { value: null, label: 'Video đã tạo' },
  { value: '1080P · 2K · 4K', label: 'Độ phân giải hỗ trợ' },
  { value: null, label: 'Thời gian hoạt động' },
];

export const USE_CASES_LINE =
  'Phù hợp để làm nội dung cho TikTok, Reels, YouTube Shorts và quảng cáo bán hàng';
