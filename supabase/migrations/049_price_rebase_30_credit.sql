-- ========================================================
-- Migration 049: Giảm giá các gói theo mốc 2.000đ / 30 credit.
-- Tỷ lệ: 2.000đ / 30 credit ≈ 66,67đ/credit, làm tròn đến 1.000đ.
-- Gói Dùng Thử : 30 credit  -> 2.000đ
-- Nạp Nhanh    : 60 credit  -> 4.000đ   (8.000đ/phút)
-- Nạp Mạnh     : 120 credit -> 8.000đ   (8.000đ/phút)
-- Gói Khởi Đầu : 80 token   -> 5.000đ
-- Gói Sáng Tạo : 200 token  -> 13.000đ
-- Gói Doanh Nghiệp: 500 token -> 33.000đ
-- Gói Sản Xuất : 1.333 token -> 89.000đ
-- Đơn hàng cũ giữ nguyên amount_vnd và credits đã lưu.
-- ========================================================

UPDATE public.credit_packs SET price_vnd = 2000  WHERE id = 'pack_trial';
UPDATE public.credit_packs SET price_vnd = 4000  WHERE id = 'pack_topup';
UPDATE public.credit_packs SET price_vnd = 8000  WHERE id = 'pack_boost';
UPDATE public.credit_packs SET price_vnd = 5000  WHERE id = 'member_starter';
UPDATE public.credit_packs SET price_vnd = 13000 WHERE id = 'member_creator';
UPDATE public.credit_packs SET price_vnd = 33000 WHERE id = 'member_agency';
UPDATE public.credit_packs SET price_vnd = 89000 WHERE id = 'member_bulk';
