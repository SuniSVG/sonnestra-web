-- 032: Dịch video (LocalSub). Tách khỏi bảng jobs để worker video không nhận nhầm tác vụ.
-- Trừ token khi bắt đầu; hoàn đủ nếu thất bại, bị dừng, hoặc treo quá 3 giờ.
-- Mỗi người chỉ có một tác vụ đang chạy tại một thời điểm.

CREATE TABLE IF NOT EXISTS public.translation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'done', 'failed')),
  credit_cost INTEGER NOT NULL CHECK (credit_cost >= 1),
  duration_seconds NUMERIC(10, 2) NOT NULL CHECK (duration_seconds > 0),
  source_lang TEXT NOT NULL CHECK (char_length(source_lang) BETWEEN 2 AND 10),
  target_lang TEXT NOT NULL CHECK (char_length(target_lang) BETWEEN 2 AND 10),
  file_name TEXT NOT NULL DEFAULT '' CHECK (char_length(file_name) <= 255),
  error TEXT CHECK (error IS NULL OR char_length(error) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS translation_jobs_user_idx ON public.translation_jobs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS translation_jobs_running_idx ON public.translation_jobs (status, created_at) WHERE status = 'running';

ALTER TABLE public.translation_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.translation_jobs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.translation_jobs TO service_role;

-- (1) Kết thúc một tác vụ và hoàn token nếu thất bại. Chỉ gọi khi đang 'running', nên không hoàn hai lần.
CREATE OR REPLACE FUNCTION public.finish_translation_job(p_job_id UUID, p_status TEXT, p_error TEXT)
RETURNS VOID AS $$
DECLARE
  v_job RECORD;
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
    PERFORM 1 FROM public.profiles WHERE id = v_job.user_id FOR UPDATE;
    PERFORM public.grant_tokens(
      v_job.user_id, 'refund', v_job.credit_cost, NULL,
      'translate_refund', 'translation', p_job_id::text, NULL
    );
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- (2) Tự động đóng các tác vụ treo quá 3 giờ (tab bị đóng giữa chừng) và hoàn token.
CREATE OR REPLACE FUNCTION public.expire_stale_translation_jobs(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  r RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR r IN
    SELECT id FROM public.translation_jobs
    WHERE user_id = p_user_id AND status = 'running'
      AND created_at < now() - interval '3 hours'
  LOOP
    PERFORM public.finish_translation_job(r.id, 'failed', 'Tác vụ bị treo quá 3 giờ, đã hoàn token.');
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- (3) Trừ token và tạo tác vụ, trong một transaction có khóa profile.
CREATE OR REPLACE FUNCTION public.debit_translation_job(
  p_user_id UUID,
  p_cost INTEGER,
  p_source_lang TEXT,
  p_target_lang TEXT,
  p_duration NUMERIC,
  p_file_name TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_current INTEGER;
  v_new INTEGER;
  v_job_id UUID;
  v_running INTEGER;
BEGIN
  IF p_cost IS NULL OR p_cost < 1 THEN
    RAISE EXCEPTION 'INVALID_COST: %', p_cost;
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  PERFORM public.expire_stale_translation_jobs(p_user_id);

  SELECT count(*) INTO v_running FROM public.translation_jobs
  WHERE user_id = p_user_id AND status = 'running';
  IF v_running >= 1 THEN
    RAISE EXCEPTION 'MAX_CONCURRENT_EXCEEDED: Bạn đang có một video dịch chạy. Hãy đợi nó xong hoặc dừng nó trước.';
  END IF;

  PERFORM public.sync_membership_locked(p_user_id);
  v_current := public.get_user_credit_balance(p_user_id);
  IF v_current < p_cost THEN
    RAISE EXCEPTION 'INSUFFICIENT_CREDITS: current balance is %, required is %', v_current, p_cost;
  END IF;

  PERFORM public.consume_tokens(p_user_id, p_cost);
  v_new := v_current - p_cost;

  INSERT INTO public.translation_jobs (user_id, credit_cost, duration_seconds, source_lang, target_lang, file_name)
  VALUES (p_user_id, p_cost, p_duration, p_source_lang, p_target_lang, COALESCE(p_file_name, ''))
  RETURNING id INTO v_job_id;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
  VALUES (p_user_id, -p_cost, v_new, 'translate_debit', 'translation', v_job_id::text);

  RETURN jsonb_build_object('job_id', v_job_id, 'new_balance', v_new, 'deducted', p_cost);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- (4) Đóng tác vụ theo yêu cầu của người dùng (thành công hoặc dừng). Kiểm tra quyền sở hữu.
CREATE OR REPLACE FUNCTION public.settle_translation_job(p_job_id UUID, p_user_id UUID, p_status TEXT, p_error TEXT)
RETURNS JSONB AS $$
DECLARE
  v_owner UUID;
  v_status TEXT;
  v_balance INTEGER;
BEGIN
  SELECT user_id, status INTO v_owner, v_status FROM public.translation_jobs WHERE id = p_job_id;
  IF NOT FOUND OR v_owner <> p_user_id THEN
    RAISE EXCEPTION 'JOB_NOT_FOUND';
  END IF;

  PERFORM public.finish_translation_job(p_job_id, p_status, p_error);

  SELECT status INTO v_status FROM public.translation_jobs WHERE id = p_job_id;
  v_balance := public.get_user_credit_balance(p_user_id);
  RETURN jsonb_build_object('job_id', p_job_id, 'status', v_status, 'balance', v_balance);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.finish_translation_job(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.expire_stale_translation_jobs(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.debit_translation_job(UUID, INTEGER, TEXT, TEXT, NUMERIC, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.settle_translation_job(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.debit_translation_job(UUID, INTEGER, TEXT, TEXT, NUMERIC, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.settle_translation_job(UUID, UUID, TEXT, TEXT) TO service_role;
