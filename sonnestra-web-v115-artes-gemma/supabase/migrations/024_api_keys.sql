-- ========================================================
-- Migration 024: API key cho API riêng của web (/api/v1)
--
-- Chỉ lưu SHA-256 của khóa, không lưu khóa gốc. Khóa gốc chỉ hiện một lần lúc tạo.
-- key_prefix (12 ký tự đầu) để người dùng nhận ra khóa trong danh sách.
-- Bật RLS và không tạo policy nào: chỉ server (service role) đọc/ghi bảng này.
-- ========================================================

CREATE TABLE IF NOT EXISTS public.api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT 'Mặc định' CHECK (char_length(name) BETWEEN 1 AND 60),
    key_prefix TEXT NOT NULL,
    key_hash TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS api_keys_user_idx ON public.api_keys (user_id);

ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
