-- ========================================================
-- Migration 045: Artes chat — hội thoại, tin nhắn, bảng (artifacts)
--
-- Quy ước giống các bảng khác của dự án:
--   * RLS bật, KHÔNG tạo policy: chỉ server (service role) đọc/ghi.
--     API route luôn kiểm tra user_id trước khi trả dữ liệu.
--   * Xóa hội thoại là soft delete (deleted_at) để người dùng có thể
--     khôi phục; xóa tài khoản thì cascade xóa toàn bộ (khớp migration 033).
-- ========================================================

-- ---------- 1. Hội thoại ----------
create table if not exists public.artes_conversations (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null default 'Cuộc trò chuyện mới',
  is_pinned        boolean not null default false,
  -- Bộ đếm cấp hội thoại: cấp số thứ tự tin nhắn (seq) một cách nguyên tử,
  -- tránh hai tin cùng seq khi người dùng gửi nhanh.
  message_seq      integer not null default 0,
  message_count    integer not null default 0,
  last_message_at  timestamptz,
  archived_at      timestamptz,
  deleted_at       timestamptz,
  created_at       timestamptz not null default timezone('utc', now()),
  updated_at       timestamptz not null default timezone('utc', now()),
  constraint artes_conv_title_len check (char_length(title) between 1 and 200),
  constraint artes_conv_seq_nonneg check (message_seq >= 0 and message_count >= 0)
);

-- Danh sách sidebar: của một người dùng, mới nhất trước, bỏ hội thoại đã xóa.
create index if not exists artes_conv_user_recent
  on public.artes_conversations (user_id, is_pinned desc, updated_at desc)
  where deleted_at is null;

-- ---------- 2. Tin nhắn ----------
create table if not exists public.artes_messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.artes_conversations(id) on delete cascade,
  -- user_id lặp lại có chủ đích: tìm tin theo người dùng và kiểm tra quyền
  -- không cần join; đồng thời là khóa cho việc xóa tài khoản.
  user_id          uuid not null references auth.users(id) on delete cascade,
  seq              integer not null,
  -- Với tin của trợ lý: trỏ tới tin của người dùng đã sinh ra nó.
  parent_id        uuid references public.artes_messages(id) on delete set null,
  role             text not null check (role in ('user', 'assistant')),
  content          text not null default '',
  -- pending: đã cấp seq, chưa bắt đầu | streaming: đang sinh
  -- complete: xong | stopped: người dùng bấm dừng (có thể có content một phần)
  -- truncated: hết giới hạn độ dài | error: lỗi | superseded: đã thay bằng lần tạo lại
  status           text not null default 'complete'
                   check (status in ('pending', 'streaming', 'complete', 'stopped', 'truncated', 'error', 'superseded')),
  error_code       text,
  -- Số token ƯỚC TÍNH (bộ đếm trong dự án, không phải tokenizer của model).
  tokens_in_est    integer not null default 0,
  tokens_out_est   integer not null default 0,
  latency_ms       integer,
  created_at       timestamptz not null default timezone('utc', now()),
  updated_at       timestamptz not null default timezone('utc', now()),
  constraint artes_msg_seq_unique unique (conversation_id, seq),
  constraint artes_msg_content_len check (char_length(content) <= 200000),
  constraint artes_msg_tokens_nonneg check (tokens_in_est >= 0 and tokens_out_est >= 0)
);

create index if not exists artes_msg_conv_seq
  on public.artes_messages (conversation_id, seq);

create index if not exists artes_msg_user_created
  on public.artes_messages (user_id, created_at desc);

-- Tin đang chờ/đang sinh: worker và client tra cứu theo trạng thái này.
create index if not exists artes_msg_inflight
  on public.artes_messages (status, created_at)
  where status in ('pending', 'streaming');

-- Tìm kiếm toàn văn trong lịch sử (ô tìm kiếm của sidebar).
create index if not exists artes_msg_fts
  on public.artes_messages using gin (to_tsvector('simple', content));

-- ---------- 3. Bảng / mã nguồn (panel "Bảng") ----------
-- Tự động tách từ tin của trợ lý: khối code có rào ``` và bảng markdown.
create table if not exists public.artes_artifacts (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.artes_conversations(id) on delete cascade,
  message_id       uuid references public.artes_messages(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  kind             text not null check (kind in ('code', 'table')),
  title            text not null,
  language         text,
  content          text not null,
  position         integer not null default 0,
  created_at       timestamptz not null default timezone('utc', now()),
  constraint artes_art_title_len check (char_length(title) between 1 and 200),
  constraint artes_art_content_len check (char_length(content) <= 200000)
);

create index if not exists artes_art_conv
  on public.artes_artifacts (conversation_id, created_at);

-- ---------- 4. Trigger updated_at ----------
create or replace function public.artes_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists artes_conv_touch on public.artes_conversations;
create trigger artes_conv_touch before update on public.artes_conversations
  for each row execute function public.artes_touch_updated_at();

drop trigger if exists artes_msg_touch on public.artes_messages;
create trigger artes_msg_touch before update on public.artes_messages
  for each row execute function public.artes_touch_updated_at();

-- ---------- 5. Cấp số thứ tự tin nhắn (nguyên tử + kiểm tra quyền) ----------
create or replace function public.artes_allocate_seq(p_conversation uuid, p_user uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seq integer;
begin
  update public.artes_conversations
     set message_seq     = message_seq + 1,
         message_count   = message_count + 1,
         last_message_at = timezone('utc', now())
   where id = p_conversation
     and user_id = p_user
     and deleted_at is null
  returning message_seq into v_seq;

  if v_seq is null then
    raise exception 'conversation_not_found' using errcode = 'P0002';
  end if;
  return v_seq;
end;
$$;

revoke all on function public.artes_allocate_seq(uuid, uuid) from public, anon, authenticated;

-- ---------- 6. RLS ----------
alter table public.artes_conversations enable row level security;
alter table public.artes_messages      enable row level security;
alter table public.artes_artifacts     enable row level security;

-- ---------- 7. Thống kê dùng để theo dõi chi phí / hạn mức ----------
-- Chỉ admin/service role đọc. Không lộ cho anon hay authenticated.
create or replace view public.artes_usage_daily as
select
  m.user_id,
  date_trunc('day', m.created_at) as day,
  count(*) filter (where m.role = 'assistant' and m.status = 'complete') as replies,
  count(*) filter (where m.status = 'error')                           as errors,
  coalesce(sum(m.tokens_in_est)  filter (where m.role = 'user'), 0)     as tokens_in_est,
  coalesce(sum(m.tokens_out_est) filter (where m.role = 'assistant'), 0) as tokens_out_est,
  round(avg(m.latency_ms) filter (where m.role = 'assistant' and m.latency_ms is not null)) as avg_latency_ms
from public.artes_messages m
group by m.user_id, date_trunc('day', m.created_at);

revoke all on public.artes_usage_daily from anon, authenticated;
