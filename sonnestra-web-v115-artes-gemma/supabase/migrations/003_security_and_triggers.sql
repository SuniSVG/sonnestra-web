-- ========================================================
-- Migration 003_security_and_triggers.sql
-- SONNESTRA Security Hardening, Triggers & Financial Ledger
-- ========================================================

-- A. Thứ tự ledger ổn định bằng cột seq (BigSerial)
ALTER TABLE public.credit_ledger ADD COLUMN IF NOT EXISTS seq BIGSERIAL;
CREATE INDEX IF NOT EXISTS idx_credit_ledger_seq ON public.credit_ledger(seq DESC);

-- Cập nhật hàm lấy số dư credit: sắp xếp theo seq DESC để luôn lấy bản ghi mới nhất chính xác
CREATE OR REPLACE FUNCTION public.get_user_credit_balance(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_balance INTEGER;
BEGIN
  SELECT balance_after INTO v_balance
  FROM public.credit_ledger
  WHERE user_id = p_user_id
  ORDER BY seq DESC
  LIMIT 1;

  RETURN COALESCE(v_balance, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- B. Xóa các policy RLS nguy hiểm cho phép client can thiệp trực tiếp
DROP POLICY IF EXISTS "Users can insert own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can update own queued jobs to cancelled" ON public.jobs;

-- C. Chỉ server (service_role) được gọi hàm tài chính
REVOKE ALL ON FUNCTION public.get_user_credit_balance(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.debit_and_create_job(UUID, TEXT, JSONB, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_failed_job(UUID, TEXT) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_user_credit_balance(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.debit_and_create_job(UUID, TEXT, JSONB, INTEGER, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_failed_job(UUID, TEXT) TO service_role;

-- D. Tự tạo profile khi đăng ký người dùng mới trong Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, COALESCE(NEW.email, ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- E. Hủy job đang chờ (queued), có hoàn credit, chỉ chủ job mới hủy được
CREATE OR REPLACE FUNCTION public.cancel_queued_job(p_job_id UUID, p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_job RECORD;
  v_balance INTEGER;
BEGIN
  SELECT * INTO v_job FROM public.jobs WHERE id = p_job_id FOR UPDATE;
  IF NOT FOUND OR v_job.user_id <> p_user_id THEN
    RAISE EXCEPTION 'JOB_NOT_FOUND';
  END IF;

  IF v_job.status <> 'queued' THEN
    RAISE EXCEPTION 'JOB_NOT_CANCELLABLE';
  END IF;

  UPDATE public.jobs
  SET status = 'cancelled', finished_at = now()
  WHERE id = p_job_id;

  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  v_balance := public.get_user_credit_balance(p_user_id);

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
  VALUES (p_user_id, v_job.credit_cost, v_balance + v_job.credit_cost, 'job_cancelled', 'job', p_job_id::text);

  RETURN jsonb_build_object('success', true, 'refunded', v_job.credit_cost, 'new_balance', v_balance + v_job.credit_cost);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.cancel_queued_job(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_queued_job(UUID, UUID) TO service_role;

-- F. Cập nhật hàm hoàn credit cho job thất bại (ngăn hoàn tiền cho job đã done hoặc không phải failed)
CREATE OR REPLACE FUNCTION public.refund_failed_job(p_job_id UUID, p_reason TEXT DEFAULT 'job_failed')
RETURNS JSONB AS $$
DECLARE
  v_job RECORD;
  v_already_refunded BOOLEAN;
  v_current_balance INTEGER;
  v_new_balance INTEGER;
BEGIN
  -- Khóa và kiểm tra trạng thái job
  SELECT * INTO v_job FROM public.jobs WHERE id = p_job_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'JOB_NOT_FOUND';
  END IF;

  -- Bắt buộc trạng thái phải là 'failed'
  IF v_job.status <> 'failed' THEN
    RAISE EXCEPTION 'JOB_NOT_FAILED';
  END IF;

  -- Kiểm tra chống hoàn tiền 2 lần (Idempotency)
  SELECT EXISTS (
    SELECT 1 FROM public.credit_ledger
    WHERE ref_type = 'job' AND ref_id = p_job_id::text AND reason = p_reason
  ) INTO v_already_refunded;

  IF v_already_refunded THEN
    RETURN jsonb_build_object('success', true, 'message', 'ALREADY_REFUNDED', 'job_id', p_job_id);
  END IF;

  -- Khóa profile và cộng lại credit
  PERFORM 1 FROM public.profiles WHERE id = v_job.user_id FOR UPDATE;
  v_current_balance := public.get_user_credit_balance(v_job.user_id);
  v_new_balance := v_current_balance + v_job.credit_cost;

  UPDATE public.jobs
  SET status = 'refunded'
  WHERE id = p_job_id;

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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.refund_failed_job(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_failed_job(UUID, TEXT) TO service_role;
