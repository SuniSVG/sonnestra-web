-- 042: Bản miễn phí dùng được không cần đăng nhập.
-- Khách được đếm theo hai khóa đã băm: thiết bị (cookie ngẫu nhiên) và địa chỉ IP.
-- Khóa đã băm nên không lưu IP hay cookie gốc. Chỉ service role đọc và ghi bảng này.

CREATE TABLE IF NOT EXISTS public.free_anon_usage (
  id BIGSERIAL PRIMARY KEY,
  feature TEXT NOT NULL CHECK (feature IN ('video', 'image')),
  anon_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS free_anon_usage_key_idx
  ON public.free_anon_usage (feature, anon_key, created_at);

ALTER TABLE public.free_anon_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.free_anon_usage FROM PUBLIC, anon, authenticated;

-- Kiểm tra cả hai hạn mức rồi ghi nhận lượt trong cùng một giao dịch.
-- Khóa tư vấn theo IP để hai yêu cầu song song từ cùng mạng không vượt hạn mức.
CREATE OR REPLACE FUNCTION public.claim_free_anon_slot(
    p_feature TEXT,
    p_device_key TEXT,
    p_ip_key TEXT,
    p_day_start TIMESTAMPTZ,
    p_device_limit INT,
    p_ip_limit INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_device_used INT;
    v_ip_used INT;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext(p_feature || ':' || p_ip_key));

    SELECT count(*) INTO v_device_used
    FROM public.free_anon_usage
    WHERE feature = p_feature AND anon_key = p_device_key AND created_at >= p_day_start;

    SELECT count(*) INTO v_ip_used
    FROM public.free_anon_usage
    WHERE feature = p_feature AND anon_key = p_ip_key AND created_at >= p_day_start;

    IF v_device_used >= p_device_limit THEN
        RETURN jsonb_build_object('status', 'device_limit', 'used', v_device_used);
    END IF;
    IF v_ip_used >= p_ip_limit THEN
        RETURN jsonb_build_object('status', 'ip_limit', 'used', v_device_used);
    END IF;

    INSERT INTO public.free_anon_usage (feature, anon_key)
    VALUES (p_feature, p_device_key), (p_feature, p_ip_key);

    RETURN jsonb_build_object('status', 'ok', 'used', v_device_used + 1);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_free_anon_slot(TEXT, TEXT, TEXT, TIMESTAMPTZ, INT, INT) FROM PUBLIC, anon, authenticated;
