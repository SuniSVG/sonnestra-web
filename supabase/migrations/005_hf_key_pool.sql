-- 005: Kho HF token xoay vòng (provider = 'hf'), bổ sung thống kê và lý do nghỉ.
-- key_encrypted lưu token đã mã hóa AES-256-GCM bằng HF_KEYS_ENCRYPTION_KEY trên VPS.

ALTER TABLE public.provider_keys
  ADD COLUMN IF NOT EXISTS ok_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quota_hits INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_used_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cooldown_reason TEXT;

-- Mỗi token chỉ lưu một lần (label = 'hf-' + id ổn định theo nội dung token)
CREATE UNIQUE INDEX IF NOT EXISTS provider_keys_provider_label_idx
  ON public.provider_keys (provider, label);

-- Chọn token nhanh: bật, không đang nghỉ, dùng lâu nhất
CREATE INDEX IF NOT EXISTS provider_keys_pick_idx
  ON public.provider_keys (provider, enabled, cooldown_until, last_used_at);
