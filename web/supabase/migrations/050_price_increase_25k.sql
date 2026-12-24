-- ========================================================
-- Migration 050: Tăng giá 4 gói tháng.
-- Gói Khởi Đầu   : 5.000đ   -> 30.000đ
-- Gói Sáng Tạo   : 13.000đ  -> 65.000đ
-- Gói Doanh Nghiệp: 33.000đ -> 105.000đ
-- Gói Sản Xuất   : 89.000đ  -> 185.000đ
-- Các gói nạp (Dùng Thử, Nạp Nhanh, Nạp Mạnh) giữ nguyên.
-- Đơn hàng cũ giữ nguyên amount_vnd và credits đã lưu.
-- ========================================================

UPDATE public.credit_packs SET price_vnd = 30000  WHERE id = 'member_starter';
UPDATE public.credit_packs SET price_vnd = 65000  WHERE id = 'member_creator';
UPDATE public.credit_packs SET price_vnd = 105000 WHERE id = 'member_agency';
UPDATE public.credit_packs SET price_vnd = 185000 WHERE id = 'member_bulk';
