-- ========================================================
-- Migration 021: Trạng thái phim (n8n) lưu trong jobs.options.film
-- claim_film_dispatch: đặt trạng thái queued một cách nguyên tử, chặn gửi trùng.
-- patch_film_state: ghi đè từng phần trạng thái phim, không làm mất phần khác của options.
-- ========================================================

CREATE OR REPLACE FUNCTION public.claim_film_dispatch(p_job_id UUID, p_user_id UUID, p_film JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_options JSONB;
  v_status TEXT;
BEGIN
  SELECT options INTO v_options
  FROM public.jobs
  WHERE id = p_job_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  v_status := v_options #>> '{film,status}';
  IF v_status IN ('queued', 'running', 'done') THEN
    RETURN FALSE; -- đã yêu cầu rồi, chỉ cho gửi lại khi trước đó thất bại
  END IF;

  UPDATE public.jobs
  SET options = jsonb_set(v_options, '{film}', p_film, TRUE)
  WHERE id = p_job_id;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.patch_film_state(p_job_id UUID, p_patch JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.jobs
  SET options = jsonb_set(
    options,
    '{film}',
    COALESCE(options -> 'film', '{}'::jsonb) || p_patch,
    TRUE
  )
  WHERE id = p_job_id;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_film_dispatch(UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.patch_film_state(UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_film_dispatch(UUID, UUID, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.patch_film_state(UUID, JSONB) TO service_role;
