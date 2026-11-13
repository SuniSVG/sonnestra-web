-- ========================================================
-- Migration 017: Quyết toán token cho job nhiều ảnh (lookbook)
--
-- Job lookbook trừ trước số token = số ảnh graph sẽ tạo (1 token mỗi ảnh).
-- Khi xong, worker báo số ảnh thành công (p_keep). Phần chênh lệch
-- (credit_cost - p_keep) được hoàn dạng 'refund' và credit_cost của job
-- được cập nhật về p_keep, để sổ cái và giá hiển thị luôn khớp với ảnh thật.
--
-- Idempotent: gọi lại không hoàn thêm lần nữa (kiểm tra theo ledger reason 'partial_refund').
-- ========================================================

CREATE OR REPLACE FUNCTION public.settle_job_credits(p_job_id UUID, p_keep INTEGER)
RETURNS JSONB AS $$
DECLARE
  v_job RECORD;
  v_refund INTEGER;
  v_new_balance INTEGER;
  v_already BOOLEAN;
BEGIN
  IF p_keep < 0 THEN
    RAISE EXCEPTION 'INVALID_KEEP: %', p_keep;
  END IF;

  SELECT * INTO v_job FROM public.jobs WHERE id = p_job_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'JOB_NOT_FOUND';
  END IF;

  IF p_keep > v_job.credit_cost THEN
    RAISE EXCEPTION 'INVALID_KEEP: % vượt quá số đã trừ %', p_keep, v_job.credit_cost;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.credit_ledger
    WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = 'partial_refund'
  ) INTO v_already;

  v_refund := v_job.credit_cost - p_keep;

  IF v_already OR v_refund = 0 THEN
    RETURN jsonb_build_object('success', true, 'refunded', 0, 'message', 'NOTHING_TO_SETTLE');
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = v_job.user_id FOR UPDATE;

  UPDATE public.jobs SET credit_cost = p_keep WHERE id = p_job_id;

  v_new_balance := public.grant_tokens(
    v_job.user_id, 'refund', v_refund, NULL,
    'partial_refund', 'job', p_job_id::text, NULL
  );

  RETURN jsonb_build_object(
    'success', true,
    'job_id', p_job_id,
    'refunded', v_refund,
    'kept', p_keep,
    'new_balance', v_new_balance
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.settle_job_credits(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_job_credits(UUID, INTEGER) TO service_role;
