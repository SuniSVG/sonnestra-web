-- ========================================================
-- Migration 023: Thứ tự trừ token
--
-- Ưu tiên trừ theo thứ tự:
--   1. Token hồi (plan_regen) còn lại, sắp hết kỳ trước
--   2. Token chính của gói (plan_main), sắp hết kỳ trước
--   3. Token nạp thêm và phần còn lại không hết hạn (topup, refund, legacy)
--
-- Trước đây chỉ sắp theo hạn và thời điểm cấp, nên token chính có thể bị trừ
-- trước token hồi. Hàm này thay thế phiên bản trong migration 014; quyền truy cập
-- của hàm được giữ nguyên.
-- ========================================================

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
    ORDER BY
      CASE kind
        WHEN 'plan_regen' THEN 0
        WHEN 'plan_main' THEN 1
        ELSE 2
      END,
      (expires_at IS NULL),
      expires_at,
      granted_at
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
