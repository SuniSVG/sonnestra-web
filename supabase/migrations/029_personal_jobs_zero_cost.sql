-- ========================================================
-- Migration 029: Cho phép job cá nhân (desktop) có credit_cost = 0.
--
-- Bối cảnh: app desktop ở chế độ cá nhân ghi job trực tiếp vào bảng jobs
-- bằng service key, với provider = 'personal' và credit_cost = 0 (không trừ token).
-- Ràng buộc cũ CHECK (credit_cost > 0) làm insert này bị từ chối.
--
-- An toàn vì:
--   - Chỉ 'personal' được phép cost 0. Mọi provider khác (hf, wan2.2, luma, ...)
--     vẫn bắt buộc credit_cost > 0.
--   - Web/API không bao giờ đặt provider = 'personal': provider luôn lấy từ
--     config/pricing.ts ở phía server, client không gửi được.
--   - Người dùng không có policy INSERT trên jobs (RLS), nên không tự tạo được job
--     cost 0 qua client. Chỉ service role mới insert được.
-- ========================================================

ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_credit_cost_check;

ALTER TABLE public.jobs
  ADD CONSTRAINT jobs_credit_cost_check
  CHECK (credit_cost > 0 OR provider = 'personal');

-- Kiểm tra nhanh sau khi chạy (kỳ vọng: chỉ dòng 'personal' có cost 0, không có dòng nào vi phạm):
-- SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'jobs_credit_cost_check';
-- SELECT count(*) FROM public.jobs WHERE credit_cost <= 0 AND provider <> 'personal';  -- phải = 0
