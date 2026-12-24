-- 006: Bucket ảnh tham chiếu do người dùng tải lên.
-- Bucket RIÊNG TƯ. Không tạo policy cho anon/authenticated: người dùng không đọc/ghi trực tiếp được.
-- Server cấp signed upload URL có đường dẫn gắn với user.id; worker tải ảnh bằng service role.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'reference-images',
  'reference-images',
  false,
  10485760,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];
