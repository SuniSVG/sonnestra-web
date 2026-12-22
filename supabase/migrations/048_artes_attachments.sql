-- Tài liệu đính kèm Artes: chỉ lưu thông tin tệp (id, tên, dung lượng, loại).
-- Nội dung tệp nằm trên VPS (ARTES_UPLOAD_DIR), không lưu trong Supabase.
alter table public.artes_messages
  add column if not exists attachments jsonb not null default '[]'::jsonb;

