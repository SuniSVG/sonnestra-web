-- Migration 001_initial_schema.sql
-- SONNESTRA AI Video Generation Platform

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. CREDIT PACKS TABLE
CREATE TABLE IF NOT EXISTS public.credit_packs (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    credits INTEGER NOT NULL CHECK (credits > 0),
    price_vnd BIGINT NOT NULL CHECK (price_vnd >= 0),
    active BOOLEAN NOT NULL DEFAULT true,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    pack_id TEXT NOT NULL REFERENCES public.credit_packs(id),
    amount_vnd BIGINT NOT NULL CHECK (amount_vnd > 0),
    credits INTEGER NOT NULL CHECK (credits > 0),
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'cancelled', 'refunded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    paid_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_code ON public.orders(code);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);

-- 4. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sepay_transaction_id TEXT NOT NULL UNIQUE,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    amount_vnd BIGINT NOT NULL CHECK (amount_vnd > 0),
    raw JSONB NOT NULL DEFAULT '{}'::jsonb,
    received_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_payments_sepay_tx ON public.payments(sepay_transaction_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);

-- 5. CREDIT LEDGER TABLE (Append-Only)
CREATE TABLE IF NOT EXISTS public.credit_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    delta INTEGER NOT NULL,
    balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
    reason TEXT NOT NULL,
    ref_type TEXT,
    ref_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_credit_ledger_user ON public.credit_ledger(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_ledger_ref ON public.credit_ledger(ref_type, ref_id);

-- 6. JOBS TABLE
CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'done', 'failed', 'cancelled', 'refunded')),
    prompt TEXT NOT NULL,
    options JSONB NOT NULL DEFAULT '{}'::jsonb,
    credit_cost INTEGER NOT NULL CHECK (credit_cost > 0),
    provider TEXT NOT NULL DEFAULT 'luma',
    attempts INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    output_key TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON public.jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON public.jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON public.jobs(created_at DESC);

-- 7. PROVIDER KEYS TABLE (Encrypted / Admin only)
CREATE TABLE IF NOT EXISTS public.provider_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL,
    label TEXT NOT NULL,
    key_encrypted TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT true,
    max_concurrent INTEGER NOT NULL DEFAULT 3,
    in_flight INTEGER NOT NULL DEFAULT 0,
    cooldown_until TIMESTAMPTZ,
    last_error TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. AUDIT LOG TABLE (Append-Only)
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    detail JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Profiles: users read their own profile; admins can read all
CREATE POLICY "Users can read own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

-- Credit Packs: readable by everyone
CREATE POLICY "Anyone can view active credit packs"
    ON public.credit_packs FOR SELECT
    USING (active = true);

-- Orders: users read own orders, insert own orders
CREATE POLICY "Users can read own orders"
    ON public.orders FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own orders"
    ON public.orders FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Payments: Only service_role can access
CREATE POLICY "Service role manages payments"
    ON public.payments FOR ALL
    USING (auth.role() = 'service_role');

-- Credit Ledger: users can read their own entries, only service_role writes
CREATE POLICY "Users can read own credit ledger"
    ON public.credit_ledger FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Service role writes credit ledger"
    ON public.credit_ledger FOR INSERT
    WITH CHECK (auth.role() = 'service_role');

-- Jobs: users can read own jobs, cancel own jobs if queued
CREATE POLICY "Users can read own jobs"
    ON public.jobs FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own queued jobs to cancelled"
    ON public.jobs FOR UPDATE
    USING (auth.uid() = user_id AND status = 'queued')
    WITH CHECK (auth.uid() = user_id AND status = 'cancelled');

-- Provider Keys: Only service_role
CREATE POLICY "Service role manages provider keys"
    ON public.provider_keys FOR ALL
    USING (auth.role() = 'service_role');

-- Audit Log: Only service_role
CREATE POLICY "Service role manages audit log"
    ON public.audit_log FOR ALL
    USING (auth.role() = 'service_role');

-- ==========================================
-- STORED FUNCTIONS & ATOMIC LOGIC
-- ==========================================

-- Helper: Get user current credit balance from ledger
CREATE OR REPLACE FUNCTION public.get_user_credit_balance(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
    v_balance INTEGER;
BEGIN
    SELECT balance_after INTO v_balance
    FROM public.credit_ledger
    WHERE user_id = p_user_id
    ORDER BY created_at DESC, id DESC
    LIMIT 1;

    RETURN COALESCE(v_balance, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomic Credit Debit Function (prevents negative balance, inserts ledger and job atomically)
CREATE OR REPLACE FUNCTION public.debit_and_create_job(
    p_user_id UUID,
    p_prompt TEXT,
    p_options JSONB,
    p_credit_cost INTEGER,
    p_provider TEXT DEFAULT 'luma'
)
RETURNS JSONB AS $$
DECLARE
    v_current_balance INTEGER;
    v_new_balance INTEGER;
    v_job_id UUID;
    v_profile_exists BOOLEAN;
BEGIN
    -- Check user existence and lock profile row
    PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'USER_NOT_FOUND';
    END IF;

    -- Fetch current balance
    v_current_balance := public.get_user_credit_balance(p_user_id);

    -- Check balance sufficiency
    IF v_current_balance < p_credit_cost THEN
        RAISE EXCEPTION 'INSUFFICIENT_CREDITS: current balance is %, required is %', v_current_balance, p_credit_cost;
    END IF;

    v_new_balance := v_current_balance - p_credit_cost;

    -- Create Job record
    INSERT INTO public.jobs (
        user_id,
        status,
        prompt,
        options,
        credit_cost,
        provider,
        attempts
    ) VALUES (
        p_user_id,
        'queued',
        p_prompt,
        p_options,
        p_credit_cost,
        p_provider,
        0
    ) RETURNING id INTO v_job_id;

    -- Append to Ledger
    INSERT INTO public.credit_ledger (
        user_id,
        delta,
        balance_after,
        reason,
        ref_type,
        ref_id
    ) VALUES (
        p_user_id,
        -p_credit_cost,
        v_new_balance,
        'job_creation',
        'job',
        v_job_id::text
    );

    RETURN jsonb_build_object(
        'job_id', v_job_id,
        'new_balance', v_new_balance,
        'deducted', p_credit_cost
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Idempotent Refund Function on Job Failure
CREATE OR REPLACE FUNCTION public.refund_failed_job(p_job_id UUID, p_reason TEXT DEFAULT 'job_failed')
RETURNS JSONB AS $$
DECLARE
    v_job RECORD;
    v_already_refunded BOOLEAN;
    v_current_balance INTEGER;
    v_new_balance INTEGER;
BEGIN
    -- Select and lock job
    SELECT * INTO v_job FROM public.jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'JOB_NOT_FOUND';
    END IF;

    -- Check if already refunded in ledger
    SELECT EXISTS (
        SELECT 1 FROM public.credit_ledger
        WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = p_reason
    ) INTO v_already_refunded;

    IF v_already_refunded THEN
        RETURN jsonb_build_object('success', true, 'message', 'ALREADY_REFUNDED', 'job_id', p_job_id);
    END IF;

    -- Lock profile and calculate new balance
    PERFORM 1 FROM public.profiles WHERE id = v_job.user_id FOR UPDATE;
    v_current_balance := public.get_user_credit_balance(v_job.user_id);
    v_new_balance := v_current_balance + v_job.credit_cost;

    -- Update job status to refunded
    UPDATE public.jobs
    SET status = 'refunded'
    WHERE id = p_job_id;

    -- Append refund to ledger
    INSERT INTO public.credit_ledger (
        user_id,
        delta,
        balance_after,
        reason,
        ref_type,
        ref_id
    ) VALUES (
        v_job.user_id,
        v_job.credit_cost,
        v_new_balance,
        p_reason,
        'job',
        p_job_id::text
    );

    RETURN jsonb_build_object(
        'success', true,
        'job_id', p_job_id,
        'refunded_amount', v_job.credit_cost,
        'new_balance', v_new_balance
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Seed Default Credit Packs
INSERT INTO public.credit_packs (id, name, credits, price_vnd, active, sort)
VALUES
    ('pack_starter', 'Gói Khởi Đầu', 100, 99000, true, 1),
    ('pack_creator', 'Gói Sáng Tạo', 350, 299000, true, 2),
    ('pack_agency', 'Gói Doanh Nghiệp', 1000, 799000, true, 3)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    credits = EXCLUDED.credits,
    price_vnd = EXCLUDED.price_vnd,
    sort = EXCLUDED.sort;
