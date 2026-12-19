-- ========================================================
-- Migration 034: Giữ lịch sử thanh toán khi xóa tài khoản
--
-- Trước đây orders.user_id ON DELETE CASCADE nên xóa tài khoản làm mất đơn hàng.
-- Nay đổi thành ON DELETE SET NULL: đơn hàng và giao dịch thanh toán (payments) được giữ để đối soát,
-- chỉ bỏ liên kết với người dùng đã xóa. user_id = NULL nghĩa là tài khoản đã bị xóa.
-- ========================================================

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_fkey;
ALTER TABLE public.orders ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.orders.user_id IS 'NULL khi tài khoản đã bị xóa; đơn hàng vẫn được giữ để đối soát.';
