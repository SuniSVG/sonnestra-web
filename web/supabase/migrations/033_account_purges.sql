-- ========================================================
-- Migration 033: Xóa dữ liệu người dùng (xóa toàn bộ dữ liệu và xóa tài khoản)
--
-- Web xóa các dòng trong database và file trong Supabase Storage. File đầu ra nằm trên đĩa VPS,
-- nên web ghi một yêu cầu vào bảng này. Worker VPS đọc và xóa file, rồi đánh dấu done_at.
--   mode = 'wipe'    : xóa file đầu ra của các job trong job_ids, giữ tài khoản
--   mode = 'account' : xóa toàn bộ thư mục của người dùng (tài khoản đã bị xóa)
-- Chỉ service role đọc được (RLS bật, không có policy).
-- ========================================================

CREATE TABLE IF NOT EXISTS public.account_purges (
  user_id      UUID PRIMARY KEY,
  mode         TEXT NOT NULL CHECK (mode IN ('wipe', 'account')),
  job_ids      UUID[] NOT NULL DEFAULT '{}',
  requested_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  done_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_account_purges_pending ON public.account_purges (requested_at) WHERE done_at IS NULL;

ALTER TABLE public.account_purges ENABLE ROW LEVEL SECURITY;
