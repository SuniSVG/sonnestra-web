-- 030: Khám phá video công khai: lượt xem, lịch sử xem, lịch sử tìm kiếm.
-- Dùng để xếp hạng "Dành cho bạn" và tìm kiếm cá nhân hóa. Chỉ server (service_role) đọc và ghi.

-- (1) Bộ đếm lượt xem trên video, giữ đúng bằng trigger.
ALTER TABLE public.public_videos
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0);

CREATE INDEX IF NOT EXISTS public_videos_views_idx
  ON public.public_videos (published, view_count DESC);

-- (2) Lượt xem. user_id để trống nếu khách chưa đăng nhập (vẫn được tính vào view_count).
-- progress: tỉ lệ đã xem, 0..1. Server cập nhật progress lên mức cao nhất khi người xem tiếp tục.
CREATE TABLE IF NOT EXISTS public.public_video_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.public_videos(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  progress REAL NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS public_video_views_user_idx
  ON public.public_video_views (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS public_video_views_video_user_idx
  ON public.public_video_views (video_id, user_id, created_at DESC);

-- (3) Lịch sử tìm kiếm của người đã đăng nhập (dùng làm tín hiệu sở thích).
CREATE TABLE IF NOT EXISTS public.public_video_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  query TEXT NOT NULL CHECK (char_length(query) BETWEEN 1 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS public_video_searches_user_idx
  ON public.public_video_searches (user_id, created_at DESC);

-- (4) Trigger: mỗi lượt xem mới tăng view_count một lần.
CREATE OR REPLACE FUNCTION public.sync_public_video_views()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.public_videos SET view_count = view_count + 1 WHERE id = NEW.video_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_public_video_views_count ON public.public_video_views;
CREATE TRIGGER trg_public_video_views_count
  AFTER INSERT ON public.public_video_views
  FOR EACH ROW EXECUTE FUNCTION public.sync_public_video_views();

REVOKE ALL ON FUNCTION public.sync_public_video_views() FROM PUBLIC, anon, authenticated;

-- (5) Khóa truy cập trực tiếp như các bảng 028.
ALTER TABLE public.public_video_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_video_searches ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.public_video_views, public.public_video_searches FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.public_video_views, public.public_video_searches TO service_role;
