-- ========================================================
-- Migration 013: Cập nhật bảng giá credit theo bảng giá mới
-- Chỉ thay đổi giá, số credit và mô tả của 6 gói hiện hành.
-- Đơn hàng cũ giữ nguyên amount_vnd và credits đã lưu, không bị ảnh hưởng.
-- ========================================================

INSERT INTO public.credit_packs (id, name, credits, price_vnd, active, sort, kind, validity_days, max_concurrent, description)
VALUES
  ('pack_trial',    'Dùng Thử',         30,   15000,   true, 0, 'credits', 0, 1, 'Trải nghiệm lần đầu cho người mới, mỗi tài khoản mua 1 lần'),
  ('pack_topup',    'Nạp Nhanh',        60,   30000,   true, 1, 'credits', 0, 1, 'Mua thêm linh hoạt khi cần nạp nhanh ít credit'),
  ('pack_starter',  'Gói Khởi Đầu',     240,  110000,  true, 2, 'credits', 0, 1, 'Thích hợp cho cá nhân làm quen với mô hình video Wan 2.2 và FLUX'),
  ('pack_creator',  'Gói Sáng Tạo',     600,  260000,  true, 3, 'credits', 0, 2, 'Dành cho nhà sáng tạo nội dung TikTok, Reels cần video chuẩn điện ảnh'),
  ('pack_agency',   'Gói Doanh Nghiệp', 1500, 600000,  true, 4, 'credits', 0, 3, 'Tối ưu cho nhà bán hàng Shopee/Lazada và agency sản xuất quảng cáo hàng loạt'),
  ('pack_bulk',     'Gói Sản Xuất',     4000, 1500000, true, 5, 'credits', 0, 3, 'Giá mỗi credit thấp nhất, tối đa lợi nhuận cho sản xuất quy mô lớn')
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

-- Ngừng bán các gói tháng và gói token cũ.
-- Không xóa dòng: đơn hàng và hồ sơ người dùng cũ vẫn tham chiếu tới các id này (khóa ngoại).
UPDATE public.credit_packs
SET active = false
WHERE id IN ('plan_pro', 'plan_business', 'pack_token_200', 'pack_token_500', 'pack_token_1000');
