-- ========================================================
-- Migration 022: Thu phí dựng phim khi người dùng bấm "Dựng phim", không thu lúc tạo lookbook.
-- charge_film: trừ token dựng phim, không trừ hai lần cho cùng một job (ghi ledger 'film_charge').
-- refund_film: hoàn đúng số đã trừ cho phim lỗi (ghi ledger 'film_refund', gọi lại không hoàn thêm).
-- claim_film_dispatch: cho phép gửi lại nếu yêu cầu treo quá 20 phút không có kết quả.
-- ========================================================

CREATE OR REPLACE FUNCTION public.charge_film(p_job_id UUID, p_user_id UUID, p_cost INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance INTEGER;
  v_new INTEGER;
  v_charged INTEGER;
  v_refunded INTEGER;
BEGIN
  IF p_cost <= 0 THEN
    RAISE EXCEPTION 'INVALID_COST';
  END IF;

  PERFORM 1 FROM public.jobs WHERE id = p_job_id AND user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'JOB_NOT_FOUND';
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;

  SELECT count(*) INTO v_charged FROM public.credit_ledger
  WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = 'film_charge';
  SELECT count(*) INTO v_refunded FROM public.credit_ledger
  WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = 'film_refund';
  -- Đã trừ mà chưa hoàn: không trừ thêm
  IF v_charged > v_refunded THEN
    RETURN jsonb_build_object('charged', false, 'message', 'ALREADY_CHARGED');
  END IF;

  PERFORM public.sync_membership_locked(p_user_id);
  v_balance := public.get_user_credit_balance(p_user_id);
  IF v_balance < p_cost THEN
    RAISE EXCEPTION 'INSUFFICIENT_CREDITS';
  END IF;

  PERFORM public.consume_tokens(p_user_id, p_cost);
  v_new := v_balance - p_cost;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
  VALUES (p_user_id, -p_cost, v_new, 'film_charge', 'job', p_job_id::text);

  RETURN jsonb_build_object('charged', true, 'amount', p_cost, 'new_balance', v_new);
END;
$$;

CREATE OR REPLACE FUNCTION public.refund_film(p_job_id UUID, p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_charged INTEGER;
  v_refunded INTEGER;
  v_amount INTEGER;
  v_new INTEGER;
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;

  SELECT COALESCE(SUM(-delta), 0) INTO v_charged FROM public.credit_ledger
  WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = 'film_charge';
  SELECT COALESCE(SUM(delta), 0) INTO v_refunded FROM public.credit_ledger
  WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = 'film_refund';

  v_amount := v_charged - v_refunded;
  IF v_amount <= 0 THEN
    RETURN jsonb_build_object('refunded', 0, 'message', 'NOTHING_TO_REFUND');
  END IF;

  v_new := public.grant_tokens(p_user_id, 'refund', v_amount, NULL, 'film_refund', 'job', p_job_id::text, NULL);
  RETURN jsonb_build_object('refunded', v_amount, 'new_balance', v_new);
END;
$$;

-- Yêu cầu queued quá 20 phút coi như treo: cho gửi lại. Không trừ hai lần nhờ charge_film.
CREATE OR REPLACE FUNCTION public.claim_film_dispatch(p_job_id UUID, p_user_id UUID, p_film JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_options JSONB;
  v_status TEXT;
  v_requested TIMESTAMPTZ;
BEGIN
  SELECT options INTO v_options
  FROM public.jobs
  WHERE id = p_job_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  v_status := v_options #>> '{film,status}';
  v_requested := (v_options #>> '{film,requestedAt}')::timestamptz;

  IF v_status IN ('running', 'done') THEN
    RETURN FALSE;
  END IF;
  IF v_status = 'queued' AND v_requested > now() - INTERVAL '20 minutes' THEN
    RETURN FALSE;
  END IF;

  UPDATE public.jobs
  SET options = jsonb_set(v_options, '{film}', p_film, TRUE)
  WHERE id = p_job_id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.charge_film(UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_film(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_film_dispatch(UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.charge_film(UUID, UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_film(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_film_dispatch(UUID, UUID, JSONB) TO service_role;
