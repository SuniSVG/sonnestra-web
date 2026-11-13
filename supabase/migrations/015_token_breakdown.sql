-- ========================================================
-- Migration 015: Tổng hợp token cho giao diện (Navbar, Hồ sơ)
-- Trả về số dư token nạp thêm (không hết hạn), trạng thái gói, tiến độ kỳ,
-- và token hồi trong ngày. Hàm này khóa profile và đồng bộ gói trước khi đọc.
-- ========================================================

CREATE OR REPLACE FUNCTION public.get_token_breakdown(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_balance INTEGER;
  v_permanent INTEGER;
  v_plan RECORD;
  v_granted INTEGER := 0;
  v_remaining INTEGER := 0;
  v_regen_today INTEGER := 0;
  v_regen_period INTEGER := 0;
  v_days_left INTEGER := 0;
  v_today DATE := public.today_vn();
  v_day_start TIMESTAMPTZ := (public.today_vn()::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh');
  v_planned INTEGER := 0;
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  PERFORM public.sync_membership_locked(p_user_id);

  v_balance := public.get_user_credit_balance(p_user_id);

  SELECT COALESCE(SUM(remaining), 0) INTO v_permanent
  FROM public.token_grants
  WHERE user_id = p_user_id AND expires_at IS NULL;

  SELECT p.plan_id AS id,
         c.name AS name,
         p.plan_expires_at AS expires_at,
         COALESCE(c.daily_regen_tokens, 0) AS daily,
         COALESCE(c.validity_days, 30) AS period_days,
         COALESCE(c.credits, 0) AS main_tokens
  INTO v_plan
  FROM public.profiles p
  LEFT JOIN public.credit_packs c ON c.id = p.plan_id
  WHERE p.id = p_user_id;

  IF v_plan.id IS NULL OR v_plan.expires_at IS NULL OR v_plan.expires_at <= now() THEN
    RETURN jsonb_build_object('balance', v_balance, 'permanent', v_permanent, 'plan', NULL);
  END IF;

  SELECT COALESCE(SUM(amount), 0), COALESCE(SUM(remaining), 0)
  INTO v_granted, v_remaining
  FROM public.token_grants
  WHERE user_id = p_user_id
    AND kind IN ('plan_main', 'plan_regen')
    AND expires_at = v_plan.expires_at;

  SELECT COALESCE(SUM(amount), 0) INTO v_regen_today
  FROM public.token_grants
  WHERE user_id = p_user_id AND kind = 'plan_regen'
    AND expires_at = v_plan.expires_at AND granted_at >= v_day_start;

  SELECT COALESCE(SUM(amount), 0) INTO v_regen_period
  FROM public.token_grants
  WHERE user_id = p_user_id AND kind = 'plan_regen'
    AND expires_at = v_plan.expires_at;

  v_days_left := GREATEST(0, CEIL(EXTRACT(EPOCH FROM (v_plan.expires_at - now())) / 86400))::INTEGER;
  v_planned := v_plan.main_tokens + v_plan.daily * v_plan.period_days;

  RETURN jsonb_build_object(
    'balance', v_balance,
    'permanent', v_permanent,
    'plan', jsonb_build_object(
      'id', v_plan.id,
      'name', v_plan.name,
      'expires_at', v_plan.expires_at,
      'period_days', v_plan.period_days,
      'days_left', v_days_left,
      'daily', v_plan.daily,
      'main_tokens', v_plan.main_tokens,
      'planned_total', v_planned,
      'period_granted', v_granted,
      'period_remaining', v_remaining,
      'regen_today', v_regen_today,
      'regen_period_total', v_regen_period,
      'next_regen_at', ((v_today + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.get_token_breakdown(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_token_breakdown(UUID) TO service_role;
