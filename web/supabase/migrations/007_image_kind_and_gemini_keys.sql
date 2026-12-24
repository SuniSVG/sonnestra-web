-- 007: (1) Ảnh dùng chung hàng đợi với video: thêm cột kind cho jobs.
--      (2) provider_keys nhận thêm 'gemini' (HF token vẫn là 'hf').
--      (3) debit_and_create_job nhận p_kind. Thân hàm giữ nguyên như 001, chỉ thêm kind.
-- Chạy trong Supabase SQL Editor. Chạy lại an toàn (idempotent) khi đã có các cột và hàm này.

-- 1. Loại job: video (mặc định, các job cũ đều là video) hoặc image
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'video';

ALTER TABLE public.jobs
  DROP CONSTRAINT IF EXISTS jobs_kind_check;
ALTER TABLE public.jobs
  ADD CONSTRAINT jobs_kind_check CHECK (kind IN ('video', 'image'));

-- Lịch sử theo người dùng và loại (trang dashboard lọc theo loại)
CREATE INDEX IF NOT EXISTS jobs_user_kind_created_idx
  ON public.jobs (user_id, kind, created_at DESC);

-- 2. Khóa API: 'hf' (token Hugging Face, xoay vòng) và 'gemini'.
-- NOT VALID: không kiểm tra các dòng cũ, chỉ kiểm tra dòng mới. Sau khi dọn dòng cũ, chạy:
--   ALTER TABLE public.provider_keys VALIDATE CONSTRAINT provider_keys_provider_check;
ALTER TABLE public.provider_keys
  DROP CONSTRAINT IF EXISTS provider_keys_provider_check;
ALTER TABLE public.provider_keys
  ADD CONSTRAINT provider_keys_provider_check CHECK (provider IN ('hf', 'gemini')) NOT VALID;

-- Chống trùng khóa Gemini: index (provider, label) đã có từ 005. Label Gemini = 'gemini-' + id theo nội dung.

-- 3. RPC tạo job có loại. Bỏ chữ ký cũ rồi tạo lại (tránh trùng overload).
DROP FUNCTION IF EXISTS public.debit_and_create_job(UUID, TEXT, JSONB, INTEGER, TEXT);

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
    IF p_kind NOT IN ('video', 'image') THEN
        RAISE EXCEPTION 'INVALID_KIND: %', p_kind;
    END IF;

    -- Khóa dòng profile để chống hai yêu cầu cùng trừ credit một lúc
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
