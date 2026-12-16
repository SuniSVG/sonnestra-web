-- 043: Kho phim Hồng Quả (metadata công khai, không có video).
-- VPS đồng bộ mỗi 6 giờ bằng service role và ghi cả bản dịch tiếng Việt.
-- Trang đọc công khai: ai cũng đọc được, nhưng chỉ service role được ghi.

CREATE TABLE IF NOT EXISTS public.hongguo_series (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  title_vi TEXT,
  episode_count INT NOT NULL DEFAULT 0,
  ep_duration_sec INT NOT NULL DEFAULT 0,
  score TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_vi TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  tags_vi TEXT[],
  cover TEXT NOT NULL DEFAULT '',
  official_url TEXT NOT NULL,
  sections TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hongguo_series_sections_idx ON public.hongguo_series USING GIN (sections);
CREATE INDEX IF NOT EXISTS hongguo_series_episodes_idx ON public.hongguo_series (episode_count DESC, id);

CREATE TABLE IF NOT EXISTS public.hongguo_sync_status (
  id INT PRIMARY KEY CHECK (id = 1),
  last_success_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ,
  ok BOOLEAN NOT NULL DEFAULT false,
  last_error TEXT
);

INSERT INTO public.hongguo_sync_status (id, ok) VALUES (1, false) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.hongguo_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hongguo_sync_status ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS hongguo_series_public_read ON public.hongguo_series;
CREATE POLICY hongguo_series_public_read ON public.hongguo_series
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS hongguo_sync_status_public_read ON public.hongguo_sync_status;
CREATE POLICY hongguo_sync_status_public_read ON public.hongguo_sync_status
  FOR SELECT TO anon, authenticated USING (true);

REVOKE INSERT, UPDATE, DELETE ON public.hongguo_series FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.hongguo_sync_status FROM anon, authenticated;
