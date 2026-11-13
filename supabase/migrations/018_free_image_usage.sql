-- ========================================================
-- Migration 018: Hạn mức tạo ảnh miễn phí theo ngày
-- Tách riêng với hạn mức video. Mỗi tài khoản được N lượt/ngày (giờ Việt Nam).
-- Kiểm tra và ghi lượt nằm trong một hàm, khóa bằng advisory lock để tránh vượt hạn mức khi bấm nhiều lần.
-- ========================================================

CREATE TABLE IF NOT EXISTS public.free_image_usage (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS free_image_usage_user_day_idx ON public.free_image_usage (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS free_image_usage_created_idx ON public.free_image_usage (created_at DESC);

-- Không có policy: chỉ service role (máy chủ) truy cập được
ALTER TABLE public.free_image_usage ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.claim_free_image_slot(
  p_user_id UUID,
  p_day_start TIMESTAMPTZ,
  p_user_limit INT
) RETURNS JSONB AS $$
DECLARE
  v_user INT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('free_image_claim'));

  SELECT count(*) INTO v_user
  FROM public.free_image_usage
  WHERE user_id = p_user_id AND created_at >= p_day_start;

  IF v_user >= p_user_limit THEN
    RETURN jsonb_build_object('status', 'user_limit', 'used', v_user);
  END IF;

  INSERT INTO public.free_image_usage (user_id) VALUES (p_user_id);

  RETURN jsonb_build_object('status', 'ok', 'used', v_user + 1);
END;
$$ LANGUAGE plpgsql;

REVOKE ALL ON FUNCTION public.claim_free_image_slot(UUID, TIMESTAMPTZ, INT) FROM PUBLIC, anon, authenticated;
