-- ========================================================
-- Migration 016: Cập nhật giá gói Nạp Nhanh và thêm gói Nạp Mạnh.
-- Nạp Nhanh: 29.000đ / 60 credit (0.5 phút), quy đổi 58.000đ/phút.
-- Nạp Mạnh : 55.000đ / 120 credit (1 phút), quy đổi 55.000đ/phút.
-- Đơn hàng cũ giữ nguyên amount_vnd và credits đã lưu.
-- ========================================================

-- Nhường chỗ sort để gói mới nằm sau Nạp Nhanh
UPDATE public.credit_packs
SET sort = sort + 1
WHERE sort >= 2 AND id <> 'pack_boost';

INSERT INTO public.credit_packs (id, name, credits, price_vnd, active, sort, kind, validity_days, max_concurrent, description)
VALUES
  ('pack_topup', 'Nạp Nhanh', 60,  29000, true, 1, 'credits', 0, 1, 'Mua thêm linh hoạt khi cần nạp nhanh ít credit'),
  ('pack_boost', 'Nạp Mạnh',  120, 55000, true, 2, 'credits', 0, 1, 'Nạp nhiều hơn, giá mỗi phút thấp hơn cho nhu cầu thường xuyên')
ON CONFLICT (id) DO UPDATE SET
  name           = EXCLUDED.name,
  credits        = EXCLUDED.credits,
  price_vnd      = EXCLUDED.price_vnd,
  active         = EXCLUDED.active,
  sort           = EXCLUDED.sort,
  kind           = EXCLUDED.kind,
  validity_days  = EXCLUDED.validity_days,
  max_concurrent = EXCLUDED.max_concurrent,
  description    = EXCLUDED.description;
