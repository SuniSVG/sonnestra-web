-- ========================================================
-- Migration 020: Kiểm soát đơn chờ thanh toán (pending)
-- 1. Tự xóa đơn pending quá 30 phút (chạy mỗi lần tạo đơn và theo lịch pg_cron nếu có).
-- 2. Tối đa 5 đơn được tạo trong 1 phút cho mỗi người dùng, đếm trong DB nên đúng trên mọi instance.
-- 3. Tạo đơn trong một hàm có khóa theo người dùng để hai yêu cầu đồng thời không vượt giới hạn.
-- Chạy trên Supabase SQL Editor sau 019.
-- ========================================================

CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders(user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.purge_expired_pending_orders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  -- Đơn pending chưa có dòng payments nào (payments chỉ gắn khi đã thanh toán), nên xóa an toàn.
  DELETE FROM public.orders
  WHERE status = 'pending'
    AND created_at < now() - INTERVAL '30 minutes';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_pending_order(
  p_user_id UUID,
  p_pack_id TEXT,
  p_prefix TEXT,
  p_amount_vnd BIGINT,
  p_credits INTEGER
)
RETURNS SETOF public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recent INTEGER;
  v_row public.orders;
  v_attempt INTEGER;
  v_code TEXT;
BEGIN
  -- Khóa theo người dùng: hai yêu cầu đồng thời của cùng một người phải xếp hàng, không lọt qua giới hạn
  PERFORM pg_advisory_xact_lock(hashtextextended('create_order:' || p_user_id::text, 0));

  PERFORM public.purge_expired_pending_orders();

  SELECT count(*) INTO v_recent
  FROM public.orders
  WHERE user_id = p_user_id
    AND created_at > now() - INTERVAL '1 minute';

  IF v_recent >= 5 THEN
    RAISE EXCEPTION 'ORDER_RATE_LIMITED';
  END IF;

  FOR v_attempt IN 1..5 LOOP
    v_code := p_prefix || lpad((floor(random() * 1000000))::INTEGER::TEXT, 6, '0');
    BEGIN
      INSERT INTO public.orders (user_id, pack_id, amount_vnd, credits, code, status, created_at, expires_at)
      VALUES (p_user_id, p_pack_id, p_amount_vnd, p_credits, v_code, 'pending', now(), now() + INTERVAL '30 minutes')
      RETURNING * INTO v_row;
      RETURN NEXT v_row;
      RETURN;
    EXCEPTION WHEN unique_violation THEN
      NULL; -- trùng mã, thử mã khác
    END;
  END LOOP;

  RAISE EXCEPTION 'ORDER_CODE_COLLISION';
END;
$$;

-- Lịch dọn định kỳ (cần bật extension pg_cron trên Supabase). Nếu chưa bật, chỉ thông báo.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    EXECUTE $cron$SELECT cron.schedule('purge-pending-orders', '*/5 * * * *', 'SELECT public.purge_expired_pending_orders()')$cron$;
  ELSE
    RAISE NOTICE 'pg_cron chưa bật: đơn pending vẫn được dọn mỗi khi có đơn mới.';
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Không đặt được lịch pg_cron: %', SQLERRM;
END $$;

REVOKE ALL ON FUNCTION public.purge_expired_pending_orders() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_pending_order(UUID, TEXT, TEXT, BIGINT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_pending_orders() TO service_role;
GRANT EXECUTE ON FUNCTION public.create_pending_order(UUID, TEXT, TEXT, BIGINT, INTEGER) TO service_role;
