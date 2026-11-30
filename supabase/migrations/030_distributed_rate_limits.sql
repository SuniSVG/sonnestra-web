-- Giới hạn tần suất dùng chung giữa mọi instance máy chủ (Netlify chạy nhiều instance,
-- bộ đếm trong bộ nhớ của từng instance không ngăn được tấn công phân tán).
-- Chỉ service role được gọi hàm; người dùng cuối không truy cập trực tiếp bảng.

CREATE TABLE IF NOT EXISTS public.rate_limit_hits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL DEFAULT 0
);

ALTER TABLE public.rate_limit_hits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limit_hits FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS TABLE (allowed boolean, remaining integer, reset_seconds integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.rate_limit_hits%ROWTYPE;
  now_ts timestamptz := now();
BEGIN
  INSERT INTO public.rate_limit_hits AS t (key, window_start, hits)
  VALUES (p_key, now_ts, 1)
  ON CONFLICT (key) DO UPDATE SET
    window_start = CASE
      WHEN t.window_start + make_interval(secs => p_window_seconds) <= now_ts THEN now_ts
      ELSE t.window_start END,
    hits = CASE
      WHEN t.window_start + make_interval(secs => p_window_seconds) <= now_ts THEN 1
      ELSE t.hits + 1 END
  RETURNING * INTO r;

  allowed := r.hits <= p_limit;
  remaining := GREATEST(p_limit - r.hits, 0);
  reset_seconds := GREATEST(
    CEIL(EXTRACT(EPOCH FROM (r.window_start + make_interval(secs => p_window_seconds) - now_ts)))::integer,
    0
  );
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, integer, integer) TO service_role;

-- Dọn các bộ đếm cũ (hơn 1 ngày) để bảng không phình. Gọi định kỳ bằng pg_cron nếu có, hoặc chạy tay.
-- DELETE FROM public.rate_limit_hits WHERE window_start < now() - interval '1 day';
