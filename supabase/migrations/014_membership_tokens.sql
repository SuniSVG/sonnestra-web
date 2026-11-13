-- ========================================================
-- Migration 014: Token chính + token hồi hằng ngày, hết hạn theo kỳ gói
--
-- Hai loại sản phẩm:
--   * Token nạp thêm (kind = 'credits'): mua một lần, KHÔNG hết hạn.
--   * Gói thành viên (kind = 'plan'): token chính cấp khi mua, cộng thêm
--     daily_regen_tokens mỗi ngày trong kỳ 30 ngày. Toàn bộ token gói hết hạn
--     khi kỳ kết thúc. Ngày tính theo múi giờ Asia/Ho_Chi_Minh.
--
-- Cơ chế:
--   * token_grants: mỗi lần cấp token là một dòng, có số còn lại và hạn.
--   * credit_ledger vẫn là sổ cái chính (balance_after), mọi thay đổi đều ghi vào đây.
--   * Trừ token: ưu tiên token có hạn (sắp hết hạn trước), sau đó mới tới token không hạn.
--   * Hồi và hết hạn được xử lý lười (lazy) mỗi khi đọc số dư hoặc tạo job,
--     không cần cron. Mọi thao tác đều giữ khóa profiles FOR UPDATE.
-- ========================================================

-- A. Cấu hình gói
ALTER TABLE public.credit_packs
  ADD COLUMN IF NOT EXISTS daily_regen_tokens INTEGER NOT NULL DEFAULT 0 CHECK (daily_regen_tokens >= 0);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS plan_regen_date DATE;

-- B. Sổ token theo từng lần cấp
CREATE TABLE IF NOT EXISTS public.token_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('topup', 'plan_main', 'plan_regen', 'refund', 'legacy')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  remaining INTEGER NOT NULL CHECK (remaining >= 0),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  expires_at TIMESTAMPTZ,            -- NULL = không hết hạn
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  CHECK (remaining <= amount)
);

CREATE INDEX IF NOT EXISTS idx_token_grants_user_exp ON public.token_grants(user_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_token_grants_user_rem ON public.token_grants(user_id) WHERE remaining > 0;

ALTER TABLE public.token_grants ENABLE ROW LEVEL SECURITY;

-- C. Hàm tiện ích
CREATE OR REPLACE FUNCTION public.today_vn()
RETURNS DATE AS $$
  SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
$$ LANGUAGE sql STABLE;

-- Cấp token: ghi token_grants và một dòng credit_ledger. Gọi khi đã khóa profile.
CREATE OR REPLACE FUNCTION public.grant_tokens(
  p_user UUID,
  p_kind TEXT,
  p_amount INTEGER,
  p_expires TIMESTAMPTZ,
  p_reason TEXT,
  p_ref_type TEXT,
  p_ref_id TEXT,
  p_order UUID
) RETURNS INTEGER AS $$
DECLARE
  v_balance INTEGER;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT';
  END IF;

  v_balance := public.get_user_credit_balance(p_user) + p_amount;

  INSERT INTO public.token_grants (user_id, kind, amount, remaining, expires_at, order_id)
  VALUES (p_user, p_kind, p_amount, p_amount, p_expires, p_order);

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
  VALUES (p_user, p_amount, v_balance, p_reason, p_ref_type, p_ref_id);

  RETURN v_balance;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Hết hạn: đưa mọi token đã quá hạn về 0 và ghi một dòng 'expired' vào sổ cái. Gọi khi đã khóa profile.
CREATE OR REPLACE FUNCTION public.expire_token_grants(p_user UUID)
RETURNS INTEGER AS $$
DECLARE
  v_total INTEGER;
  v_balance INTEGER;
BEGIN
  SELECT COALESCE(SUM(remaining), 0) INTO v_total
  FROM public.token_grants
  WHERE user_id = p_user AND remaining > 0 AND expires_at IS NOT NULL AND expires_at <= now();

  IF v_total = 0 THEN
    RETURN 0;
  END IF;

  UPDATE public.token_grants
  SET remaining = 0
  WHERE user_id = p_user AND remaining > 0 AND expires_at IS NOT NULL AND expires_at <= now();

  v_balance := public.get_user_credit_balance(p_user) - v_total;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
  VALUES (p_user, -v_total, v_balance, 'expired', 'expiry', now()::text);

  RETURN v_total;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Đồng bộ gói thành viên: hết hạn token cũ, rồi cấp token hồi cho các ngày chưa nhận
-- (tính đến hôm nay, không vượt quá ngày hết kỳ). Gọi khi đã khóa profile.
CREATE OR REPLACE FUNCTION public.sync_membership_locked(p_user UUID)
RETURNS VOID AS $$
DECLARE
  v_plan_id TEXT;
  v_exp TIMESTAMPTZ;
  v_regen DATE;
  v_daily INTEGER;
  v_today DATE := public.today_vn();
  v_end DATE;
  v_upto DATE;
  v_from DATE;
  v_days INTEGER;
BEGIN
  PERFORM public.expire_token_grants(p_user);

  SELECT p.plan_id, p.plan_expires_at, p.plan_regen_date, COALESCE(c.daily_regen_tokens, 0)
  INTO v_plan_id, v_exp, v_regen, v_daily
  FROM public.profiles p
  LEFT JOIN public.credit_packs c ON c.id = p.plan_id
  WHERE p.id = p_user;

  IF v_plan_id IS NULL OR v_exp IS NULL OR v_exp <= now() OR v_daily = 0 THEN
    RETURN;
  END IF;

  v_end := (v_exp AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_upto := LEAST(v_today, v_end);
  v_from := COALESCE(v_regen, v_today - 1);
  v_days := v_upto - v_from;

  IF v_days > 0 THEN
    PERFORM public.grant_tokens(
      p_user, 'plan_regen', v_days * v_daily, v_exp,
      'plan_regen', 'plan', v_plan_id, NULL
    );
    UPDATE public.profiles SET plan_regen_date = v_upto WHERE id = p_user;
  ELSIF v_regen IS NULL THEN
    UPDATE public.profiles SET plan_regen_date = v_upto WHERE id = p_user;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trừ token theo thứ tự: token có hạn trước (hết hạn sớm trước), token không hạn sau.
CREATE OR REPLACE FUNCTION public.consume_tokens(p_user UUID, p_amount INTEGER)
RETURNS VOID AS $$
DECLARE
  r RECORD;
  v_need INTEGER := p_amount;
  v_take INTEGER;
BEGIN
  FOR r IN
    SELECT id, remaining
    FROM public.token_grants
    WHERE user_id = p_user AND remaining > 0
    ORDER BY (expires_at IS NULL), expires_at, granted_at
    FOR UPDATE
  LOOP
    EXIT WHEN v_need <= 0;
    v_take := LEAST(r.remaining, v_need);
    UPDATE public.token_grants SET remaining = remaining - v_take WHERE id = r.id;
    v_need := v_need - v_take;
  END LOOP;

  IF v_need > 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_CREDITS: tokens grants do not cover %', p_amount;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- D. Số dư hiển thị: khóa profile, đồng bộ gói rồi trả số dư
CREATE OR REPLACE FUNCTION public.refresh_token_balance(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  PERFORM public.sync_membership_locked(p_user_id);
  RETURN public.get_user_credit_balance(p_user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- E. Tạo job: thay phiên bản trong 009, thêm đồng bộ gói và trừ theo grant
CREATE OR REPLACE FUNCTION public.debit_and_create_job(
    p_user_id UUID,
    p_prompt TEXT,
    p_options JSONB,
    p_credit_cost INTEGER,
    p_provider TEXT DEFAULT 'luma',
    p_kind TEXT DEFAULT 'video'
)
RETURNS JSONB AS $$
DECLARE
    v_current_balance INTEGER;
    v_new_balance INTEGER;
    v_job_id UUID;
BEGIN
    IF p_kind NOT IN ('video', 'image', 'prompt', 'script') THEN
        RAISE EXCEPTION 'INVALID_KIND: %', p_kind;
    END IF;

    PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'USER_NOT_FOUND';
    END IF;

    PERFORM public.sync_membership_locked(p_user_id);
    v_current_balance := public.get_user_credit_balance(p_user_id);

    IF v_current_balance < p_credit_cost THEN
        RAISE EXCEPTION 'INSUFFICIENT_CREDITS: current balance is %, required is %', v_current_balance, p_credit_cost;
    END IF;

    PERFORM public.consume_tokens(p_user_id, p_credit_cost);
    v_new_balance := v_current_balance - p_credit_cost;

    INSERT INTO public.jobs (
        user_id, status, prompt, options, credit_cost, provider, attempts, kind
    ) VALUES (
        p_user_id, 'queued', p_prompt, p_options, p_credit_cost, p_provider, 0, p_kind
    ) RETURNING id INTO v_job_id;

    INSERT INTO public.credit_ledger (
        user_id, delta, balance_after, reason, ref_type, ref_id
    ) VALUES (
        p_user_id, -p_credit_cost, v_new_balance, 'job_creation', 'job', v_job_id::text
    );

    RETURN jsonb_build_object(
        'job_id', v_job_id,
        'new_balance', v_new_balance,
        'deducted', p_credit_cost
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- F. Hủy job đang chờ: hoàn token dạng 'refund' (không hết hạn)
CREATE OR REPLACE FUNCTION public.cancel_queued_job(p_job_id UUID, p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_job RECORD;
  v_balance INTEGER;
BEGIN
  SELECT * INTO v_job FROM public.jobs WHERE id = p_job_id FOR UPDATE;
  IF NOT FOUND OR v_job.user_id <> p_user_id THEN
    RAISE EXCEPTION 'JOB_NOT_FOUND';
  END IF;

  IF v_job.status <> 'queued' THEN
    RAISE EXCEPTION 'JOB_NOT_CANCELLABLE';
  END IF;

  UPDATE public.jobs
  SET status = 'cancelled', finished_at = now()
  WHERE id = p_job_id;

  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  v_balance := public.grant_tokens(
    p_user_id, 'refund', v_job.credit_cost, NULL,
    'job_cancelled', 'job', p_job_id::text, NULL
  );

  RETURN jsonb_build_object('success', true, 'refunded', v_job.credit_cost, 'new_balance', v_balance);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- G. Hoàn token cho job lỗi: giữ nguyên kiểm tra idempotency, cấp dạng 'refund'
CREATE OR REPLACE FUNCTION public.refund_failed_job(p_job_id UUID, p_reason TEXT DEFAULT 'job_failed')
RETURNS JSONB AS $$
DECLARE
  v_job RECORD;
  v_already_refunded BOOLEAN;
  v_new_balance INTEGER;
BEGIN
  SELECT * INTO v_job FROM public.jobs WHERE id = p_job_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'JOB_NOT_FOUND';
  END IF;

  IF v_job.status <> 'failed' THEN
    RAISE EXCEPTION 'JOB_NOT_FAILED';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.credit_ledger
    WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = p_reason
  ) INTO v_already_refunded;

  IF v_already_refunded THEN
    RETURN jsonb_build_object('success', true, 'message', 'ALREADY_REFUNDED', 'job_id', p_job_id);
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = v_job.user_id FOR UPDATE;

  UPDATE public.jobs SET status = 'refunded' WHERE id = p_job_id;

  v_new_balance := public.grant_tokens(
    v_job.user_id, 'refund', v_job.credit_cost, NULL,
    p_reason, 'job', p_job_id::text, NULL
  );

  RETURN jsonb_build_object(
    'success', true,
    'job_id', p_job_id,
    'refunded_amount', v_job.credit_cost,
    'new_balance', v_new_balance
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- H. Thanh toán SePay: thay phiên bản trong 004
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
  v_active BOOLEAN;
  v_end TIMESTAMPTZ;
BEGIN
  BEGIN
    INSERT INTO public.payments (sepay_transaction_id, amount_vnd, raw)
    VALUES (p_tx_id, p_amount, p_raw)
    RETURNING id INTO v_payment_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('status', 'duplicate');
  END;

  SELECT * INTO v_order FROM public.orders WHERE code = p_order_code FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'unknown_order');
  END IF;

  IF v_order.status = 'paid' THEN
    RETURN jsonb_build_object('status', 'already_paid', 'order_id', v_order.id);
  END IF;

  IF v_order.status NOT IN ('pending', 'expired') THEN
    RETURN jsonb_build_object('status', 'not_payable', 'order_id', v_order.id);
  END IF;

  IF p_amount < v_order.amount_vnd THEN
    RETURN jsonb_build_object(
      'status', 'underpaid',
      'order_id', v_order.id,
      'required', v_order.amount_vnd,
      'transferred', p_amount
    );
  END IF;

  SELECT * INTO v_pack FROM public.credit_packs WHERE id = v_order.pack_id;

  PERFORM 1 FROM public.profiles WHERE id = v_order.user_id FOR UPDATE;
  PERFORM public.sync_membership_locked(v_order.user_id);

  UPDATE public.orders SET status = 'paid', paid_at = now() WHERE id = v_order.id;
  UPDATE public.payments SET order_id = v_order.id WHERE id = v_payment_id;

  IF v_pack.kind = 'plan' THEN
    SELECT (plan_expires_at IS NOT NULL AND plan_expires_at > now())
    INTO v_active
    FROM public.profiles WHERE id = v_order.user_id;

    SELECT GREATEST(COALESCE(plan_expires_at, now()), now()) + make_interval(days => v_pack.validity_days)
    INTO v_end
    FROM public.profiles WHERE id = v_order.user_id;

    -- Gói mới (hoặc gói cũ đã hết): hôm nay nhận luôn token hồi đầu tiên
    UPDATE public.profiles
    SET plan_id = v_pack.id,
        plan_expires_at = v_end,
        plan_regen_date = CASE WHEN v_active THEN plan_regen_date ELSE public.today_vn() - 1 END
    WHERE id = v_order.user_id;

    v_balance := public.grant_tokens(
      v_order.user_id, 'plan_main', v_order.credits, v_end,
      'order_payment', 'order', v_order.id::text, v_order.id
    );

    PERFORM public.sync_membership_locked(v_order.user_id);
    v_balance := public.get_user_credit_balance(v_order.user_id);
  ELSE
    v_balance := public.grant_tokens(
      v_order.user_id, 'topup', v_order.credits, NULL,
      'order_payment', 'order', v_order.id::text, v_order.id
    );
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

-- I. Quyền truy cập: chỉ service_role được gọi
REVOKE ALL ON FUNCTION public.today_vn() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grant_tokens(UUID, TEXT, INTEGER, TIMESTAMPTZ, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.expire_token_grants(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_membership_locked(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.consume_tokens(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refresh_token_balance(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.apply_sepay_payment(TEXT, BIGINT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.debit_and_create_job(UUID, TEXT, JSONB, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cancel_queued_job(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_failed_job(UUID, TEXT) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.refresh_token_balance(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.apply_sepay_payment(TEXT, BIGINT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.debit_and_create_job(UUID, TEXT, JSONB, INTEGER, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_queued_job(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_failed_job(UUID, TEXT) TO service_role;

-- J. Danh mục gói
ALTER TABLE public.credit_packs ALTER COLUMN daily_regen_tokens SET DEFAULT 0;

-- Nạp thêm: chỉ còn Dùng Thử và Nạp Nhanh. Bốn gói cũ đổi thành gói thành viên bên dưới.
UPDATE public.credit_packs
SET active = false
WHERE id IN ('pack_starter', 'pack_creator', 'pack_agency', 'pack_bulk');

INSERT INTO public.credit_packs (id, name, credits, price_vnd, active, sort, kind, validity_days, max_concurrent, description, daily_regen_tokens)
VALUES
  ('member_starter',  'Gói Khởi Đầu',     80,   110000,  true, 10, 'plan', 30, 1, '80 token chính và 20 token hồi mỗi ngày',           20),
  ('member_creator',  'Gói Sáng Tạo',     200,  260000,  true, 11, 'plan', 30, 2, '200 token chính và 40 token hồi mỗi ngày',          40),
  ('member_agency',   'Gói Doanh Nghiệp', 500,  600000,  true, 12, 'plan', 30, 3, '500 token chính và 80 token hồi mỗi ngày',          80),
  ('member_bulk',     'Gói Sản Xuất',     1333, 1500000, true, 13, 'plan', 30, 3, '1.333 token chính và 150 token hồi mỗi ngày',     150)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  credits = EXCLUDED.credits,
  price_vnd = EXCLUDED.price_vnd,
  active = EXCLUDED.active,
  sort = EXCLUDED.sort,
  kind = EXCLUDED.kind,
  validity_days = EXCLUDED.validity_days,
  max_concurrent = EXCLUDED.max_concurrent,
  description = EXCLUDED.description,
  daily_regen_tokens = EXCLUDED.daily_regen_tokens;

-- K. Chuyển số dư cũ sang token_grants (không hết hạn trừ khi là gói cũ còn hiệu lực)
-- Bảo đảm: tổng remaining luôn bằng số dư sổ cái sau migration.
INSERT INTO public.token_grants (user_id, kind, amount, remaining, expires_at)
SELECT p.id, 'legacy', b.bal, b.bal,
       CASE WHEN p.plan_id IS NOT NULL THEN p.plan_expires_at ELSE NULL END
FROM public.profiles p
CROSS JOIN LATERAL (SELECT public.get_user_credit_balance(p.id) AS bal) b
WHERE b.bal > 0;

-- Người đang có gói còn hạn: bắt đầu hồi từ hôm nay, tránh cấp bù ngày cũ
UPDATE public.profiles
SET plan_regen_date = public.today_vn()
WHERE plan_expires_at > now() AND plan_regen_date IS NULL;
