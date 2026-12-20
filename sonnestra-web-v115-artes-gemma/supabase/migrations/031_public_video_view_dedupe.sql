-- 031: Khử trùng lặp lượt xem trong 3 giờ.
--
-- Quy tắc: mỗi người (đăng nhập theo user_id, khách theo khóa ẩn danh từ IP + trình duyệt)
-- chỉ được tính MỘT lượt cho mỗi video trong 3 giờ kể từ lượt được tính gần nhất.
-- Trong khoảng đó, lượt xem tiếp theo chỉ nâng tiến độ xem, không tăng view_count.
--
-- Hàm record_public_video_view làm toàn bộ việc trong một transaction, có khóa theo (video, người):
-- hai yêu cầu đến cùng lúc không thể cùng được tính.

-- (1) Khóa khử trùng lặp. Dòng cũ (trước migration này) giữ nguyên là một lượt riêng, không đụng tới.
ALTER TABLE public.public_video_views ADD COLUMN IF NOT EXISTS dedupe_key TEXT;
UPDATE public.public_video_views SET dedupe_key = 'legacy:' || id::text WHERE dedupe_key IS NULL;
ALTER TABLE public.public_video_views ALTER COLUMN dedupe_key SET NOT NULL;

CREATE INDEX IF NOT EXISTS public_video_views_dedupe_idx
  ON public.public_video_views (video_id, dedupe_key, created_at DESC);

-- (2) Ghi lượt xem có khử trùng lặp. Trả về true nếu đây là lượt được tính.
CREATE OR REPLACE FUNCTION public.record_public_video_view(
  p_video_id UUID,
  p_user_id UUID,
  p_visitor_key TEXT,
  p_progress REAL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key TEXT;
  v_row_id UUID;
  v_progress REAL;
BEGIN
  IF p_progress IS NULL OR p_progress < 0 OR p_progress > 1 THEN
    RAISE EXCEPTION 'progress phải nằm trong khoảng 0..1';
  END IF;

  IF p_user_id IS NOT NULL THEN
    v_key := 'u:' || p_user_id::text;
  ELSIF p_visitor_key IS NOT NULL AND length(p_visitor_key) > 0 THEN
    v_key := 'v:' || p_visitor_key;
  ELSE
    RAISE EXCEPTION 'cần user_id hoặc visitor_key';
  END IF;

  -- Khóa theo (video, người) để các lượt đồng thời xếp hàng, không ai đếm trùng
  PERFORM pg_advisory_xact_lock(hashtextextended(p_video_id::text || '|' || v_key, 0));

  SELECT id, progress INTO v_row_id, v_progress
  FROM public.public_video_views
  WHERE video_id = p_video_id
    AND dedupe_key = v_key
    AND created_at > now() - interval '3 hours'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_row_id IS NOT NULL THEN
    IF p_progress > v_progress THEN
      UPDATE public.public_video_views SET progress = p_progress WHERE id = v_row_id;
    END IF;
    RETURN false;
  END IF;

  INSERT INTO public.public_video_views (video_id, user_id, dedupe_key, progress)
  VALUES (p_video_id, p_user_id, v_key, p_progress);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.record_public_video_view(UUID, UUID, TEXT, REAL) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_public_video_view(UUID, UUID, TEXT, REAL) TO service_role;
