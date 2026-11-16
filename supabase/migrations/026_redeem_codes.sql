-- ========================================================
-- Migration 026: Mã quà tặng token (nhập mã -> nhận token)
--
-- Luồng: người dùng nhập mã -> hàm redeem_code kiểm tra giới hạn, quy cách,
-- rồi cấp token qua grant_tokens (kind = 'redeem'), ghi sổ cái credit_ledger.
-- Toàn bộ nằm trong MỘT giao dịch, khóa theo người dùng và khóa dòng mã,
-- nên bấm nhiều lần hoặc nhiều tab cùng lúc cũng không nhận quá hạn mức.
--
-- QUY CÁCH NHẬP (mỗi mã tự cấu hình, kết hợp được nhiều điều kiện):
--   require_purchase     phải từng có ít nhất 1 đơn đã thanh toán (mặc định BẬT)
--   min_paid_orders      tối thiểu N đơn đã thanh toán
--   min_paid_vnd         tổng tiền đã thanh toán tối thiểu
--   allowed_pack_ids     phải từng mua một trong các gói này (NULL = gói nào cũng được)
--   require_active_plan  đang có gói thành viên còn hạn
--   min_account_age_hours tài khoản phải đủ tuổi (chống tạo nick ảo hàng loạt)
--
-- GIỚI HẠN NHẬP (bảng redeem_settings, sửa được trong SQL Editor, không cần deploy):
--   max_failed_per_15m      nhập sai tối đa N lần / 15 phút / tài khoản, quá thì khóa tạm
--   max_failed_ip_per_15m   nhập sai tối đa N lần / 15 phút / địa chỉ IP
--   max_attempts_per_hour   tổng số lần thử tối đa / giờ / tài khoản
--   max_redeems_per_day     số mã nhận thành công tối đa / 24 giờ / tài khoản
--   max_redeems_lifetime    số mã nhận thành công tối đa trọn đời / tài khoản
-- Ngoài ra mỗi tài khoản chỉ nhập mỗi mã 1 lần (UNIQUE code_id + user_id),
-- và mỗi mã có thể giới hạn tổng lượt (max_redemptions), thời gian (starts_at, expires_at).
--
-- Tạo mã nhanh trong SQL Editor (ví dụ, xem thêm cuối file):
--   INSERT INTO redeem_codes (code, label, tokens, max_redemptions, expires_at)
--   VALUES ('CAMON2026', 'Tri ân khách cũ', 20, 500, now() + interval '30 days');
-- Chạy trên Supabase SQL Editor sau 025.
-- ========================================================

-- A. token_grants: thêm loại 'redeem'
ALTER TABLE public.token_grants DROP CONSTRAINT IF EXISTS token_grants_kind_check;
ALTER TABLE public.token_grants
  ADD CONSTRAINT token_grants_kind_check
  CHECK (kind IN ('topup', 'plan_main', 'plan_regen', 'refund', 'legacy', 'redeem'));

-- B. Cấu hình giới hạn (một dòng duy nhất)
CREATE TABLE IF NOT EXISTS public.redeem_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  max_failed_per_15m    INTEGER NOT NULL DEFAULT 5  CHECK (max_failed_per_15m > 0),
  max_failed_ip_per_15m INTEGER NOT NULL DEFAULT 20 CHECK (max_failed_ip_per_15m > 0),
  max_attempts_per_hour INTEGER NOT NULL DEFAULT 20 CHECK (max_attempts_per_hour > 0),
  max_redeems_per_day   INTEGER NOT NULL DEFAULT 3  CHECK (max_redeems_per_day > 0),
  max_redeems_lifetime  INTEGER NOT NULL DEFAULT 20 CHECK (max_redeems_lifetime > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.redeem_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

-- C. Danh mục mã
CREATE TABLE IF NOT EXISTS public.redeem_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Lưu dạng chuẩn hóa: chữ HOA và số, 4-32 ký tự (bỏ dấu gạch, khoảng trắng khi nhập)
  code TEXT NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{4,32}$'),
  label TEXT NOT NULL DEFAULT '',
  tokens INTEGER NOT NULL CHECK (tokens BETWEEN 1 AND 100000),
  -- Số ngày token tặng còn hạn dùng, kể từ lúc nhận. NULL = không hết hạn.
  token_valid_days INTEGER CHECK (token_valid_days IS NULL OR token_valid_days > 0),
  active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  max_redemptions INTEGER CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  redeemed_count INTEGER NOT NULL DEFAULT 0 CHECK (redeemed_count >= 0),
  -- Quy cách nhập
  require_purchase BOOLEAN NOT NULL DEFAULT true,
  min_paid_orders INTEGER NOT NULL DEFAULT 0 CHECK (min_paid_orders >= 0),
  min_paid_vnd BIGINT NOT NULL DEFAULT 0 CHECK (min_paid_vnd >= 0),
  allowed_pack_ids TEXT[],
  require_active_plan BOOLEAN NOT NULL DEFAULT false,
  min_account_age_hours INTEGER NOT NULL DEFAULT 0 CHECK (min_account_age_hours >= 0),
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (max_redemptions IS NULL OR redeemed_count <= max_redemptions),
  CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);

-- D. Lượt nhập thành công: mỗi tài khoản một lần cho mỗi mã
CREATE TABLE IF NOT EXISTS public.redeem_code_uses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id UUID NOT NULL REFERENCES public.redeem_codes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tokens INTEGER NOT NULL CHECK (tokens > 0),
  ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (code_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_redeem_uses_user ON public.redeem_code_uses(user_id, created_at DESC);

-- E. Nhật ký mọi lần thử (đếm giới hạn, truy vết lạm dụng)
CREATE TABLE IF NOT EXISTS public.redeem_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ip TEXT,
  code_tried TEXT,
  outcome TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_redeem_attempts_user ON public.redeem_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_redeem_attempts_ip ON public.redeem_attempts(ip, created_at DESC) WHERE ip IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_redeem_attempts_created ON public.redeem_attempts(created_at);

-- Chỉ máy chủ (service role) truy cập: bật RLS không policy và thu hồi quyền mặc định của Supabase
ALTER TABLE public.redeem_settings   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redeem_codes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redeem_code_uses  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redeem_attempts   ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.redeem_settings, public.redeem_codes, public.redeem_code_uses, public.redeem_attempts
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.redeem_attempts_id_seq FROM PUBLIC, anon, authenticated;

-- F. Chuẩn hóa mã: bỏ mọi ký tự không phải chữ/số, viết HOA
CREATE OR REPLACE FUNCTION public.normalize_redeem_code(p_code TEXT)
RETURNS TEXT AS $$
  SELECT upper(regexp_replace(COALESCE(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
$$ LANGUAGE sql IMMUTABLE;

-- G. Nhập mã. KHÔNG ném lỗi cho tình huống nghiệp vụ (để nhật ký thử vẫn được ghi),
-- luôn trả JSONB có 'status':
--   ok | invalid | expired | exhausted | already_redeemed | not_eligible
--   locked | rate_limited | daily_limit | lifetime_limit | user_not_found
CREATE OR REPLACE FUNCTION public.redeem_code(
  p_user_id UUID,
  p_code TEXT,
  p_ip TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  s public.redeem_settings;
  v_code TEXT := public.normalize_redeem_code(p_code);
  v_rc public.redeem_codes;
  v_profile RECORD;
  v_failed INTEGER;
  v_failed_ip INTEGER;
  v_hour INTEGER;
  v_oldest TIMESTAMPTZ;
  v_day INTEGER;
  v_life INTEGER;
  v_paid_count INTEGER;
  v_paid_vnd BIGINT;
  v_need_orders INTEGER;
  v_expires TIMESTAMPTZ;
  v_balance INTEGER;
BEGIN
  -- Một người dùng một lượt tại một thời điểm: đếm giới hạn luôn đúng
  PERFORM pg_advisory_xact_lock(hashtextextended('redeem:' || p_user_id::text, 0));

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'user_not_found');
  END IF;

  SELECT * INTO s FROM public.redeem_settings WHERE id = true;

  -- Dọn nhật ký cũ (thỉnh thoảng, rẻ nhờ index theo created_at)
  IF random() < 0.02 THEN
    DELETE FROM public.redeem_attempts WHERE created_at < now() - INTERVAL '30 days';
  END IF;

  -- 1. Giới hạn thử: chạy TRƯỚC khi tra mã, nên người đoán mã không biết mã nào tồn tại
  SELECT count(*), min(created_at) INTO v_failed, v_oldest
  FROM public.redeem_attempts
  WHERE user_id = p_user_id AND outcome = 'invalid' AND created_at > now() - INTERVAL '15 minutes';

  IF v_failed >= s.max_failed_per_15m THEN
    RETURN jsonb_build_object(
      'status', 'locked',
      'retry_after_seconds', GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_oldest + INTERVAL '15 minutes' - now())))::INTEGER)
    );
  END IF;

  IF p_ip IS NOT NULL THEN
    SELECT count(*) INTO v_failed_ip
    FROM public.redeem_attempts
    WHERE ip = p_ip AND outcome = 'invalid' AND created_at > now() - INTERVAL '15 minutes';
    IF v_failed_ip >= s.max_failed_ip_per_15m THEN
      RETURN jsonb_build_object('status', 'rate_limited', 'retry_after_seconds', 900);
    END IF;
  END IF;

  SELECT count(*) INTO v_hour
  FROM public.redeem_attempts
  WHERE user_id = p_user_id AND created_at > now() - INTERVAL '1 hour';
  IF v_hour >= s.max_attempts_per_hour THEN
    RETURN jsonb_build_object('status', 'rate_limited', 'retry_after_seconds', 3600);
  END IF;

  -- 2. Tra mã (khóa dòng để đếm lượt dùng chính xác)
  SELECT * INTO v_rc FROM public.redeem_codes WHERE code = v_code FOR UPDATE;

  IF NOT FOUND OR NOT v_rc.active OR (v_rc.starts_at IS NOT NULL AND v_rc.starts_at > now()) THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, left(v_code, 32), 'invalid');
    RETURN jsonb_build_object('status', 'invalid');
  END IF;

  IF v_rc.expires_at IS NOT NULL AND v_rc.expires_at <= now() THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'expired');
    RETURN jsonb_build_object('status', 'expired');
  END IF;

  IF EXISTS (SELECT 1 FROM public.redeem_code_uses WHERE code_id = v_rc.id AND user_id = p_user_id) THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'already_redeemed');
    RETURN jsonb_build_object('status', 'already_redeemed');
  END IF;

  IF v_rc.max_redemptions IS NOT NULL AND v_rc.redeemed_count >= v_rc.max_redemptions THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'exhausted');
    RETURN jsonb_build_object('status', 'exhausted');
  END IF;

  -- 3. Hạn mức nhận của tài khoản
  SELECT count(*) INTO v_day
  FROM public.redeem_code_uses
  WHERE user_id = p_user_id AND created_at > now() - INTERVAL '24 hours';
  IF v_day >= s.max_redeems_per_day THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'daily_limit');
    RETURN jsonb_build_object('status', 'daily_limit', 'limit', s.max_redeems_per_day);
  END IF;

  SELECT count(*) INTO v_life FROM public.redeem_code_uses WHERE user_id = p_user_id;
  IF v_life >= s.max_redeems_lifetime THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'lifetime_limit');
    RETURN jsonb_build_object('status', 'lifetime_limit', 'limit', s.max_redeems_lifetime);
  END IF;

  -- 4. Quy cách nhập: "đã từng mua" tính theo đơn đã thanh toán (status = 'paid')
  SELECT count(*), COALESCE(sum(amount_vnd), 0) INTO v_paid_count, v_paid_vnd
  FROM public.orders WHERE user_id = p_user_id AND status = 'paid';

  v_need_orders := GREATEST(v_rc.min_paid_orders, CASE WHEN v_rc.require_purchase THEN 1 ELSE 0 END);

  IF v_paid_count < v_need_orders THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'not_eligible');
    RETURN jsonb_build_object(
      'status', 'not_eligible',
      'requirement', CASE WHEN v_need_orders <= 1 THEN 'purchase' ELSE 'min_orders' END,
      'need', v_need_orders, 'have', v_paid_count
    );
  END IF;

  IF v_paid_vnd < v_rc.min_paid_vnd THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'not_eligible');
    RETURN jsonb_build_object('status', 'not_eligible', 'requirement', 'min_spend',
                              'need', v_rc.min_paid_vnd, 'have', v_paid_vnd);
  END IF;

  IF v_rc.allowed_pack_ids IS NOT NULL AND cardinality(v_rc.allowed_pack_ids) > 0 AND NOT EXISTS (
    SELECT 1 FROM public.orders
    WHERE user_id = p_user_id AND status = 'paid' AND pack_id = ANY (v_rc.allowed_pack_ids)
  ) THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'not_eligible');
    RETURN jsonb_build_object('status', 'not_eligible', 'requirement', 'pack',
                              'packs', to_jsonb(v_rc.allowed_pack_ids));
  END IF;

  IF v_rc.require_active_plan AND (v_profile.plan_id IS NULL OR v_profile.plan_expires_at IS NULL OR v_profile.plan_expires_at <= now()) THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'not_eligible');
    RETURN jsonb_build_object('status', 'not_eligible', 'requirement', 'plan');
  END IF;

  IF v_rc.min_account_age_hours > 0
     AND v_profile.created_at > now() - make_interval(hours => v_rc.min_account_age_hours) THEN
    INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
    VALUES (p_user_id, p_ip, v_code, 'not_eligible');
    RETURN jsonb_build_object(
      'status', 'not_eligible', 'requirement', 'account_age',
      'retry_after_seconds',
        GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_profile.created_at + make_interval(hours => v_rc.min_account_age_hours) - now())))::INTEGER)
    );
  END IF;

  -- 5. Cấp token
  PERFORM public.sync_membership_locked(p_user_id);

  v_expires := CASE WHEN v_rc.token_valid_days IS NULL THEN NULL
                    ELSE now() + make_interval(days => v_rc.token_valid_days) END;

  v_balance := public.grant_tokens(
    p_user_id, 'redeem', v_rc.tokens, v_expires,
    'redeem_code', 'redeem_code', v_rc.id::text, NULL
  );

  UPDATE public.redeem_codes SET redeemed_count = redeemed_count + 1 WHERE id = v_rc.id;

  INSERT INTO public.redeem_code_uses (code_id, user_id, tokens, ip)
  VALUES (v_rc.id, p_user_id, v_rc.tokens, p_ip);

  INSERT INTO public.redeem_attempts (user_id, ip, code_tried, outcome)
  VALUES (p_user_id, p_ip, v_code, 'ok');

  INSERT INTO public.audit_log (actor, action, target, detail)
  VALUES ('user:' || p_user_id::text, 'redeem_code', v_code,
          jsonb_build_object('tokens', v_rc.tokens, 'expires_at', v_expires, 'new_balance', v_balance));

  RETURN jsonb_build_object(
    'status', 'ok',
    'tokens', v_rc.tokens,
    'new_balance', v_balance,
    'expires_at', v_expires
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.normalize_redeem_code(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.redeem_code(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.normalize_redeem_code(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.redeem_code(UUID, TEXT, TEXT) TO service_role;

-- ========================================================
-- VÍ DỤ TẠO MÃ (chạy tay trong SQL Editor, hoặc dùng tab "Mã quà tặng" trong /admin)
--
-- 1) Mã chung cho khách đã từng mua bất kỳ gói nào, 500 lượt, 20 token, hết hạn sau 30 ngày:
--    INSERT INTO redeem_codes (code, label, tokens, max_redemptions, expires_at)
--    VALUES ('CAMON2026', 'Tri ân khách cũ', 20, 500, now() + interval '30 days');
--
-- 2) Mã cho người đã mua gói thành viên, token tặng dùng được 14 ngày:
--    INSERT INTO redeem_codes (code, label, tokens, token_valid_days, allowed_pack_ids, max_redemptions)
--    VALUES ('THANHVIEN50', 'Thưởng thành viên', 50, 14,
--            ARRAY['member_starter','member_creator','member_agency','member_bulk'], 200);
--
-- 3) Mã công khai (không cần từng mua), tài khoản phải đủ 24 giờ tuổi:
--    INSERT INTO redeem_codes (code, label, tokens, require_purchase, min_account_age_hours, max_redemptions)
--    VALUES ('CHAOBAN', 'Chào bạn mới', 5, false, 24, 1000);
--
-- Đổi giới hạn nhập:
--    UPDATE redeem_settings SET max_failed_per_15m = 3, max_redeems_per_day = 2, updated_at = now();
-- Thu hồi mã: UPDATE redeem_codes SET active = false WHERE code = 'CAMON2026';
-- ========================================================
