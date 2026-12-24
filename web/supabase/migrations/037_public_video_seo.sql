-- 037: SEO cho video công khai.
-- (1) Ảnh bìa: Google chỉ hiển thị video trong kết quả tìm kiếm khi có ảnh bìa (thumbnailUrl).
--     Ảnh nằm trong bucket công khai "public-video-thumbs" của Supabase Storage, đường dẫn lưu ở thumbnail_path.
-- (2) Chỉ mục cho video sitemap: lấy mọi video đã đăng theo ngày tạo.
-- Chạy sau 036. Chạy lại nhiều lần vẫn an toàn.

ALTER TABLE public.public_videos
  ADD COLUMN IF NOT EXISTS thumbnail_path TEXT
    CHECK (thumbnail_path IS NULL OR thumbnail_path ~ '^[0-9a-f-]{36}-[0-9]{10,16}\.jpg$');

-- Bucket công khai: ai cũng đọc được qua /storage/v1/object/public/...
-- Chỉ server (secret key) ghi được, vì không có policy INSERT/UPDATE cho người dùng.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('public-video-thumbs', 'public-video-thumbs', true, 2097152, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE
  SET public = true, file_size_limit = 2097152, allowed_mime_types = ARRAY['image/jpeg'];
