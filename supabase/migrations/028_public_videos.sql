-- 028: Video công khai (tab /videos).
-- File video nằm trên VPS tại /var/sonnestra/public/ và được nginx phục vụ tại /public/ KHÔNG cần chữ ký,
-- nên người chưa đăng nhập vẫn xem được. Bảng này chỉ lưu thông tin và bộ đếm.
-- Like và bình luận chỉ ghi qua API (service role), đã kiểm tra đăng nhập ở tầng server.

-- (1) Video
CREATE TABLE IF NOT EXISTS public.public_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  -- Tên file trong thư mục /public/ trên VPS. Không có "/" nên không thoát được thư mục.
  storage_key TEXT NOT NULL UNIQUE
    CHECK (storage_key ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,120}\.(mp4|webm)$'),
  duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  like_count INTEGER NOT NULL DEFAULT 0 CHECK (like_count >= 0),
  comment_count INTEGER NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
  published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS public_videos_published_idx
  ON public.public_videos (published, created_at DESC);

-- (2) Lượt thích: mỗi người một lần cho mỗi video
CREATE TABLE IF NOT EXISTS public.public_video_likes (
  video_id UUID NOT NULL REFERENCES public.public_videos(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (video_id, user_id)
);

-- (3) Bình luận. Admin có thể ẩn (hidden = true) thay vì xóa.
CREATE TABLE IF NOT EXISTS public.public_video_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.public_videos(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS public_video_comments_video_idx
  ON public.public_video_comments (video_id, created_at);

-- (4) Bộ đếm: giữ like_count và comment_count đúng bằng trigger, không đếm lại mỗi lần đọc.
CREATE OR REPLACE FUNCTION public.sync_public_video_likes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.public_videos SET like_count = like_count + 1 WHERE id = NEW.video_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.public_videos SET like_count = GREATEST(like_count - 1, 0) WHERE id = OLD.video_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_public_video_likes_count ON public.public_video_likes;
CREATE TRIGGER trg_public_video_likes_count
  AFTER INSERT OR DELETE ON public.public_video_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_public_video_likes();

CREATE OR REPLACE FUNCTION public.sync_public_video_comments()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NOT NEW.hidden THEN
    UPDATE public.public_videos SET comment_count = comment_count + 1 WHERE id = NEW.video_id;
  ELSIF TG_OP = 'DELETE' AND NOT OLD.hidden THEN
    UPDATE public.public_videos SET comment_count = GREATEST(comment_count - 1, 0) WHERE id = OLD.video_id;
  ELSIF TG_OP = 'UPDATE' AND NEW.hidden IS DISTINCT FROM OLD.hidden THEN
    UPDATE public.public_videos
      SET comment_count = GREATEST(comment_count + CASE WHEN NEW.hidden THEN -1 ELSE 1 END, 0)
      WHERE id = NEW.video_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_public_video_comments_count ON public.public_video_comments;
CREATE TRIGGER trg_public_video_comments_count
  AFTER INSERT OR DELETE OR UPDATE OF hidden ON public.public_video_comments
  FOR EACH ROW EXECUTE FUNCTION public.sync_public_video_comments();

-- (5) Khóa truy cập trực tiếp: chỉ server (service_role) đọc và ghi.
ALTER TABLE public.public_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_video_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_video_comments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.public_videos, public.public_video_likes, public.public_video_comments
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.public_videos, public.public_video_likes, public.public_video_comments
  TO service_role;
REVOKE ALL ON FUNCTION public.sync_public_video_likes() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_public_video_comments() FROM PUBLIC, anon, authenticated;
