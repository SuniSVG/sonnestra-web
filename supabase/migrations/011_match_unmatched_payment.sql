-- ========================================================
-- Migration 011: Ghép thủ công giao dịch chưa khớp với đơn hàng
-- Giao dịch đã lưu (order_id NULL) được gắn vào đơn, đơn chuyển sang paid và cộng credit.
-- KHÔNG chèn lại vào payments (tránh xung đột unique với bản ghi đã lưu).
-- ========================================================

CREATE OR REPLACE FUNCTION public.match_unmatched_payment(
  p_payment_id UUID,
  p_order_id UUID,
  p_actor TEXT
) RETURNS JSONB AS $$
DECLARE
  v_pay RECORD;
  v_order RECORD;
  v_kind TEXT;
  v_balance INTEGER;
BEGIN
  -- 1. Khóa giao dịch chưa khớp
  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'payment_not_found');
  END IF;
  IF v_pay.order_id IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'already_matched');
  END IF;

  -- 2. Khóa đơn hàng và kiểm tra trạng thái
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'order_not_found');
  END IF;
  IF v_order.status = 'paid' THEN
    RETURN jsonb_build_object('status', 'already_paid');
  END IF;
  IF v_order.status NOT IN ('pending', 'expired') THEN
    RETURN jsonb_build_object('status', 'not_payable');
  END IF;

  -- 3. Số tiền chuyển phải đủ
  IF v_pay.amount_vnd < v_order.amount_vnd THEN
    RETURN jsonb_build_object(
      'status', 'underpaid',
      'required', v_order.amount_vnd,
      'transferred', v_pay.amount_vnd
    );
  END IF;

  -- 4. Cộng credit (cùng logic với apply_sepay_payment)
  SELECT kind INTO v_kind FROM public.credit_packs WHERE id = v_order.pack_id;
  PERFORM 1 FROM public.profiles WHERE id = v_order.user_id FOR UPDATE;
  v_balance := public.get_user_credit_balance(v_order.user_id) + v_order.credits;

  UPDATE public.orders SET status = 'paid', paid_at = now() WHERE id = v_order.id;
  UPDATE public.payments SET order_id = v_order.id WHERE id = v_pay.id;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
  VALUES (v_order.user_id, v_order.credits, v_balance, 'order_payment_manual', 'order', v_order.id::text);

  IF v_kind = 'plan' THEN
    UPDATE public.profiles
    SET plan_id = v_order.pack_id,
        plan_expires_at = GREATEST(COALESCE(plan_expires_at, now()), now())
                          + make_interval(days => (SELECT validity_days FROM public.credit_packs WHERE id = v_order.pack_id))
    WHERE id = v_order.user_id;
  END IF;

  RETURN jsonb_build_object(
    'status', 'credited',
    'order_id', v_order.id,
    'order_code', v_order.code,
    'user_id', v_order.user_id,
    'credits', v_order.credits,
    'new_balance', v_balance,
    'actor', p_actor
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.match_unmatched_payment(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.match_unmatched_payment(UUID, UUID, TEXT) TO service_role;
