-- 008: Job nâng cấp prompt (Gemini). Kết quả là văn bản, lưu trong result_text.
-- Chạy sau 001 đến 007. Idempotent.

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS result_text TEXT;

ALTER TABLE public.jobs
  DROP CONSTRAINT IF EXISTS jobs_kind_check;
ALTER TABLE public.jobs
  ADD CONSTRAINT jobs_kind_check CHECK (kind IN ('video', 'image', 'prompt'));

-- RPC: chấp nhận loại 'prompt'. Thân hàm giữ nguyên như 007.
DROP FUNCTION IF EXISTS public.debit_and_create_job(UUID, TEXT, JSONB, INTEGER, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.debit_and_create_job(
    p_user_id UUID,
    p_prompt TEXT,
    p_options JSONB,
    p_credit_cost INTEGER,
    p_provider TEXT DEFAULT 'luma',
    p_kind TEXT DEFAULT 'video'
)
RETURNS JSONB AS $$
DECLARE
    v_current_balance INTEGER;
    v_new_balance INTEGER;
    v_job_id UUID;
BEGIN
    IF p_kind NOT IN ('video', 'image', 'prompt') THEN
        RAISE EXCEPTION 'INVALID_KIND: %', p_kind;
    END IF;

    PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'USER_NOT_FOUND';
    END IF;

    v_current_balance := public.get_user_credit_balance(p_user_id);

    IF v_current_balance < p_credit_cost THEN
        RAISE EXCEPTION 'INSUFFICIENT_CREDITS: current balance is %, required is %', v_current_balance, p_credit_cost;
    END IF;

    v_new_balance := v_current_balance - p_credit_cost;

    INSERT INTO public.jobs (
        user_id, status, prompt, options, credit_cost, provider, attempts, kind
    ) VALUES (
        p_user_id, 'queued', p_prompt, p_options, p_credit_cost, p_provider, 0, p_kind
    ) RETURNING id INTO v_job_id;

    INSERT INTO public.credit_ledger (
        user_id, delta, balance_after, reason, ref_type, ref_id
    ) VALUES (
        p_user_id, -p_credit_cost, v_new_balance, 'job_creation', 'job', v_job_id::text
    );

    RETURN jsonb_build_object(
        'job_id', v_job_id,
        'new_balance', v_new_balance,
        'deducted', p_credit_cost
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
