-- 044: Artes 1.0 (Progen) mở cho khách hàng.
-- (1) Bảng progen_jobs: ghi việc của từng người dùng để họ chỉ thấy việc của mình và để hoàn credit đúng một lần.
-- (2) progen_debit: trừ credit nguyên tử, cùng mẫu với debit_and_create_job (khóa profile, consume_tokens, ghi credit_ledger).
-- (3) progen_refund: hoàn credit đúng một lần, chỉ khi việc đã được trừ (charged = true).

CREATE TABLE IF NOT EXISTS public.progen_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  bridge_job_id TEXT UNIQUE,
  kind TEXT NOT NULL DEFAULT 'video' CHECK (kind IN ('video')),
  model TEXT NOT NULL,
  ratio TEXT NOT NULL,
  duration INTEGER NOT NULL,
  prompt TEXT NOT NULL,
  cost INTEGER NOT NULL CHECK (cost > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'queued', 'running', 'completed', 'failed')),
  files JSONB NOT NULL DEFAULT '[]'::jsonb,
  charged BOOLEAN NOT NULL DEFAULT false,
  refunded BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS progen_jobs_user_created_idx ON public.progen_jobs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS progen_jobs_files_idx ON public.progen_jobs USING GIN (files);

-- Bật RLS và không tạo policy: chỉ service_role (server) đọc/ghi.
ALTER TABLE public.progen_jobs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.progen_debit(p_user UUID, p_cost INTEGER, p_row UUID)
RETURNS INTEGER AS $$
DECLARE
  v_current INTEGER;
  v_new INTEGER;
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = p_user FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  PERFORM public.sync_membership_locked(p_user);
  v_current := public.get_user_credit_balance(p_user);

  IF v_current < p_cost THEN
    RAISE EXCEPTION 'INSUFFICIENT_CREDITS: current balance is %, required is %', v_current, p_cost;
  END IF;

  PERFORM public.consume_tokens(p_user, p_cost);
  v_new := v_current - p_cost;

  UPDATE public.progen_jobs SET charged = true, updated_at = now()
  WHERE id = p_row AND user_id = p_user;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
  VALUES (p_user, -p_cost, v_new, 'job_creation', 'progen', p_row::text);

  RETURN v_new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.progen_refund(p_progen_job UUID)
RETURNS INTEGER AS $$
DECLARE
  v_job public.progen_jobs%ROWTYPE;
  v_balance INTEGER := NULL;
BEGIN
  SELECT * INTO v_job FROM public.progen_jobs WHERE id = p_progen_job FOR UPDATE;
  IF NOT FOUND OR v_job.refunded THEN
    RETURN NULL;
  END IF;

  IF v_job.charged THEN
    PERFORM 1 FROM public.profiles WHERE id = v_job.user_id FOR UPDATE;
    v_balance := public.grant_tokens(
      v_job.user_id, 'refund', v_job.cost, NULL,
      'job_progen_failed', 'progen', p_progen_job::text, NULL
    );
  END IF;

  UPDATE public.progen_jobs
  SET refunded = v_job.charged, status = 'failed', updated_at = now()
  WHERE id = p_progen_job;

  RETURN v_balance;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.progen_debit(UUID, INTEGER, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.progen_refund(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.progen_debit(UUID, INTEGER, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.progen_refund(UUID) TO service_role;
