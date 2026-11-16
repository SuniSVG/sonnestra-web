-- ========================================================
-- Migration 027: Giảm giá 5.000đ cho mỗi gói.
-- Nguồn giá chính thức khi tạo đơn là config/pricing.ts (createOrder gửi amount_vnd cho
-- create_pending_order); bảng credit_packs chỉ là bản sao để đối chiếu và hiển thị phía admin.
--   Dùng Thử   15.000 -> 10.000
--   Nạp Nhanh  29.000 -> 24.000
--   Nạp Mạnh   55.000 -> 50.000
--   Khởi Đầu   110.000 -> 105.000
--   Sáng Tạo   260.000 -> 255.000
--   Doanh Nghiệp 600.000 -> 595.000
--   Sản Xuất   1.500.000 -> 1.495.000
-- Đơn hàng cũ giữ nguyên amount_vnd đã lưu (đơn pending cũ vẫn thanh toán theo giá cũ cho tới khi hết hạn 30 phút).
-- ========================================================

UPDATE public.credit_packs AS cp
SET price_vnd = v.price_vnd
FROM (VALUES
  ('pack_trial',     10000),
  ('pack_topup',     24000),
  ('pack_boost',     50000),
  ('member_starter', 105000),
  ('member_creator', 255000),
  ('member_agency',  595000),
  ('member_bulk',    1495000)
) AS v(id, price_vnd)
WHERE cp.id = v.id;
