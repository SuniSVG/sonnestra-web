-- ========================================================
-- Migration 004_packs_and_payments.sql
-- SONNESTRA Credit Packs, Monthly Plans & SePay Payment Processing
-- ========================================================

-- A. Mở rộng bảng credit_packs hỗ trợ phân loại (credits vs plan) và giới hạn đồng thời (max_concurrent)
ALTER TABLE public.credit_packs
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'credits' CHECK (kind IN ('credits', 'plan')),
  ADD COLUMN IF NOT EXISTS validity_days INTEGER NOT NULL DEFAULT 0 CHECK (validity_days >= 0),
  ADD COLUMN IF NOT EXISTS max_concurrent INTEGER NOT NULL DEFAULT 1 CHECK (max_concurrent > 0),
  ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';

-- B. Mở rộng bảng profiles lưu trữ gói tháng và thời hạn hiệu lực
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS plan_id TEXT REFERENCES public.credit_packs(id),
  ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMPTZ;

-- C. Cập nhật và chèn danh mục Gói Credit và Gói Tháng chuẩn
INSERT INTO public.credit_packs (id, name, credits, price_vnd, active, sort, kind, validity_days, max_concurrent, description)
VALUES
  ('pack_trial',      'Dùng Thử',         30,    49000,   true, 0, 'credits', 0,  1, 'Trải nghiệm lần đầu, mỗi tài khoản mua một lần'),
  ('pack_topup',      'Nạp Nhanh',        50,    59000,   true, 1, 'credits', 0,  1, 'Mua thêm khi cần nạp nhanh ít credit'),
  ('pack_starter',    'Gói Khởi Đầu',     100,   99000,   true, 2, 'credits', 0,  1, 'Thích hợp cho cá nhân làm quen Wan 2.2'),
  ('pack_creator',    'Gói Sáng Tạo',     350,   299000,  true, 3, 'credits', 0,  2, 'Phổ biến nhất cho nhà sáng tạo TikTok & Reels'),
  ('pack_agency',     'Gói Doanh Nghiệp', 1000,  799000,  true, 4, 'credits', 0,  3, 'Tối ưu cho nhà bán hàng E-commerce & Agency'),
  ('pack_bulk',       'Gói Sản Xuất',     3000,  1999000, true, 5, 'credits', 0,  3, 'Chi phí mỗi credit thấp nhất cho khối lượng lớn'),
  ('plan_pro',        'Pro Tháng',        400,   349000,  true, 6, 'plan',    30, 3, 'Đồng thời 3 job, 400 credits, thời hạn 30 ngày'),
  ('plan_business',   'Business Tháng',   1500,  1099000, true, 7, 'plan',    30, 5, 'Đồng thời 5 job, 1.500 credits, thời hạn 30 ngày')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  credits = EXCLUDED.credits,
  price_vnd = EXCLUDED.price_vnd,
  sort = EXCLUDED.sort,
  kind = EXCLUDED.kind,
  validity_days = EXCLUDED.validity_days,
  max_concurrent = EXCLUDED.max_concurrent,
  description = EXCLUDED.description;

-- D. Hàm xử lý thanh toán SePay nguyên tử trong một Transaction Postgres
CREATE OR REPLACE FUNCTION public.apply_sepay_payment(
  p_tx_id TEXT,
  p_amount BIGINT,
  p_order_code TEXT,
  p_raw JSONB
) RETURNS JSONB AS $$
DECLARE
  v_order RECORD;
  v_pack RECORD;
  v_payment_id UUID;
  v_balance INTEGER;
BEGIN
  -- 1. Insert trước: unique constraint trên sepay_transaction_id chặn giao dịch trùng ngay lập tức
  BEGIN
    INSERT INTO public.payments (sepay_transaction_id, amount_vnd, raw)
    VALUES (p_tx_id, p_amount, p_raw)
    RETURNING id INTO v_payment_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('status', 'duplicate');
  END;

  -- 2. Tìm đơn hàng theo mã code và khóa dòng FOR UPDATE
  SELECT * INTO v_order FROM public.orders WHERE code = p_order_code FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'unknown_order');
  END IF;

  -- 3. Kiểm tra nếu đơn hàng đã được thanh toán trước đó
  IF v_order.status = 'paid' THEN
    RETURN jsonb_build_object('status', 'already_paid', 'order_id', v_order.id);
  END IF;

  -- 4. Kiểm tra trạng thái đơn hàng có hợp lệ để thanh toán không
  IF v_order.status NOT IN ('pending', 'expired') THEN
    RETURN jsonb_build_object('status', 'not_payable', 'order_id', v_order.id);
  END IF;

  -- 5. Chuyển thiếu tiền: giữ bản ghi payment để admin đối soát, không cộng credit
  IF p_amount < v_order.amount_vnd THEN
    RETURN jsonb_build_object(
      'status', 'underpaid',
      'order_id', v_order.id,
      'required', v_order.amount_vnd,
      'transferred', p_amount
    );
  END IF;

  -- 6. Lấy thông tin gói credit/plan
  SELECT * INTO v_pack FROM public.credit_packs WHERE id = v_order.pack_id;

  -- 7. Khóa dòng profile và tính toán số dư mới
  PERFORM 1 FROM public.profiles WHERE id = v_order.user_id FOR UPDATE;
  v_balance := public.get_user_credit_balance(v_order.user_id) + v_order.credits;

  -- 8. Cập nhật đơn hàng sang paid và liên kết payment
  UPDATE public.orders
  SET status = 'paid', paid_at = now()
  WHERE id = v_order.id;

  UPDATE public.payments
  SET order_id = v_order.id
  WHERE id = v_payment_id;

  -- 9. Ghi sổ cái credit_ledger (Append-only)
  INSERT INTO public.credit_ledger (
    user_id,
    delta,
    balance_after,
    reason,
    ref_type,
    ref_id
  ) VALUES (
    v_order.user_id,
    v_order.credits,
    v_balance,
    'order_payment',
    'order',
    v_order.id::text
  );

  -- 10. Nếu là gói tháng (plan), cập nhật plan_id và gia hạn plan_expires_at
  IF v_pack.kind = 'plan' THEN
    UPDATE public.profiles
    SET plan_id = v_pack.id,
        plan_expires_at = GREATEST(COALESCE(plan_expires_at, now()), now())
                          + make_interval(days => v_pack.validity_days)
    WHERE id = v_order.user_id;
  END IF;

  RETURN jsonb_build_object(
    'status', 'credited',
    'order_id', v_order.id,
    'credits', v_order.credits,
    'new_balance', v_balance,
    'kind', COALESCE(v_pack.kind, 'credits')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Chỉ cấp quyền gọi hàm apply_sepay_payment cho service_role, cấm hoàn toàn anon & authenticated
REVOKE ALL ON FUNCTION public.apply_sepay_payment(TEXT, BIGINT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_sepay_payment(TEXT, BIGINT, TEXT, JSONB) TO service_role;
