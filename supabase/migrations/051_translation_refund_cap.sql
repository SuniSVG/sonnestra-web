-- Trình duyệt tự báo kết quả dịch, nên trạng thái 'failed' không đáng tin:
-- dịch xong rồi báo lỗi (hoặc đóng tab, chờ 3 giờ) là được hoàn đủ token.
-- Giới hạn: mỗi tài khoản tối đa 3 lần hoàn token dịch trong 24 giờ.
CREATE OR REPLACE FUNCTION public.finish_translation_job(p_job_id UUID, p_status TEXT, p_error TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_job RECORD;
  v_refunds INTEGER;
BEGIN
  IF p_status NOT IN ('done', 'failed') THEN
    RAISE EXCEPTION 'INVALID_STATUS: %', p_status;
  END IF;

  SELECT * INTO v_job FROM public.translation_jobs WHERE id = p_job_id FOR UPDATE;
  IF NOT FOUND OR v_job.status <> 'running' THEN
    RETURN;
  END IF;

  UPDATE public.translation_jobs
  SET status = p_status, error = p_error, finished_at = timezone('utc'::text, now())
  WHERE id = p_job_id;

  IF p_status = 'failed' THEN
    -- Khóa hồ sơ trước khi đếm để hai yêu cầu song song không cùng lọt qua
    PERFORM 1 FROM public.profiles WHERE id = v_job.user_id FOR UPDATE;
    SELECT count(*) INTO v_refunds FROM public.credit_ledger
    WHERE user_id = v_job.user_id AND reason = 'translate_refund'
      AND created_at > now() - interval '24 hours';
    IF v_refunds < 3 THEN
      PERFORM public.grant_tokens(
        v_job.user_id, 'refund', v_job.credit_cost, NULL,
        'translate_refund', 'translation', p_job_id::text, NULL
      );
    END IF;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.finish_translation_job(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_translation_job(UUID, TEXT, TEXT) TO service_role;
