-- ========================================================
-- Migration 026: Chế độ hành động (bản video tăng tốc x1.25)
--
-- Khi người dùng bật chế độ hành động, worker render bản thường (output_key)
-- rồi tạo thêm bản tăng tốc x1.25 (fast_output_key). Cột này rỗng với mọi job khác.
-- Không cần backfill: job cũ giữ nguyên.
-- ========================================================

ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS fast_output_key TEXT;
