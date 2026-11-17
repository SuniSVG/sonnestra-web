-- ========================================================
-- Migration 028: Giảm giá để 1 token = 200đ, nên video 5s 720p (10 token) = 2.000đ.
-- Số token/credit không đổi; chỉ đổi giá bán.
-- Nguồn giá chính thức khi tạo đơn là config/pricing.ts (createOrder gửi amount_vnd cho
-- create_pending_order); bảng credit_packs chỉ là bản sao để đối chiếu và hiển thị phía admin.
--   Dùng Thử     10.000 -> 6.000     (30 credit)
--   Nạp Nhanh    24.000 -> 12.000    (60 credit)
--   Nạp Mạnh     50.000 -> 24.000    (120 credit)
--   Khởi Đầu     105.000 -> 16.000   (80 token)
--   Sáng Tạo     255.000 -> 40.000   (200 token)
--   Doanh Nghiệp 595.000 -> 100.000  (500 token)
--   Sản Xuất     1.495.000 -> 266.600 (1.333 token)
-- Đơn hàng cũ giữ nguyên amount_vnd đã lưu (đơn pending cũ vẫn thanh toán theo giá cũ cho tới khi hết hạn).
-- ========================================================

UPDATE public.credit_packs AS cp
SET price_vnd = v.price_vnd
FROM (VALUES
  ('pack_trial',     6000),
  ('pack_topup',     12000),
  ('pack_boost',     24000),
  ('member_starter', 16000),
  ('member_creator', 40000),
  ('member_agency',  100000),
  ('member_bulk',    266600)
) AS v(id, price_vnd)
WHERE cp.id = v.id;
