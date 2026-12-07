-- 029: Tên và mô tả phim do admin nhập cho từng job lookbook.
-- Chỉ ghi/đọc qua API admin (service role). RLS bật, không có policy nên client không truy cập trực tiếp được.

CREATE TABLE IF NOT EXISTS public.film_meta (
  job_id UUID PRIMARY KEY REFERENCES public.jobs(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.film_meta ENABLE ROW LEVEL SECURITY;
