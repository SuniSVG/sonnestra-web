-- ========================================================
-- Migration 035: cấu hình chat riêng của từng người dùng
-- (chỉ dẫn hệ thống và tham số sinh câu trả lời).
-- Chỉ server (service role) đọc và ghi, nên bật RLS và không tạo policy,
-- giống các bảng khác trong dự án.
-- ========================================================

create table if not exists public.chat_settings (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  system_prompt text    not null default '',
  temperature   numeric(3,2) not null default 1.00,
  top_p         numeric(3,2) not null default 0.95,
  thinking      boolean not null default true,
  updated_at    timestamptz not null default timezone('utc'::text, now()),
  constraint chat_settings_system_prompt_len check (char_length(system_prompt) <= 4000),
  constraint chat_settings_temperature_range check (temperature between 0 and 2),
  constraint chat_settings_top_p_range check (top_p between 0 and 1)
);

alter table public.chat_settings enable row level security;
