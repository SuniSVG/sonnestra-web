-- ========================================================
-- Migration 025: thư viện prompt và prompt kịch bản, đọc qua API riêng (/api/v1/prompts, /api/v1/script-prompts).
-- Desktop không còn đọc Supabase cũ. Chỉ server (service role) đọc bảng này, nên bật RLS và không tạo policy.
-- Nhập dữ liệu cũ: xuất từ project cũ rồi insert vào đây (xem docs/API-V1.md).
-- ========================================================

create table if not exists public.prompts (
  id          bigint generated always as identity primary key,
  title       text    not null,
  category    text    not null default 'Khác',
  body        text    not null,
  sort        int     not null default 0,
  active      boolean not null default true,
  updated_at  timestamptz not null default now()
);
create unique index if not exists prompts_category_title_uq on public.prompts (category, title);
alter table public.prompts enable row level security;

create table if not exists public.script_prompts (
  id          bigint generated always as identity primary key,
  pkey        text    not null unique,
  version     text    not null default 'v1',
  body        text    not null,
  active      boolean not null default true,
  updated_at  timestamptz not null default now()
);
alter table public.script_prompts enable row level security;
