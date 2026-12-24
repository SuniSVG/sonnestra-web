-- ========================================================
-- Migration 047: Artes — phản hồi (thích / không thích), sửa tin nhắn,
-- và đánh dấu đồng bộ sang VPS lưu dữ liệu huấn luyện.
--
-- Quy ước giống 046: RLS bật, KHÔNG tạo policy, chỉ server đọc/ghi.
-- ========================================================

-- 1. Tin nhắn: liên kết tin đã sửa với tin gốc, và thời điểm đồng bộ VPS.
alter table public.artes_messages
  add column if not exists replaces_id uuid references public.artes_messages(id) on delete set null,
  add column if not exists train_synced_at timestamptz;

-- 2. Phản hồi của người dùng cho từng câu trả lời (mỗi người một phản hồi cho mỗi tin).
create table if not exists public.artes_feedback (
  id               uuid primary key default gen_random_uuid(),
  message_id       uuid not null references public.artes_messages(id) on delete cascade,
  conversation_id  uuid not null references public.artes_conversations(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  rating           text not null check (rating in ('like', 'dislike')),
  reasons          text[] not null default '{}',
  comment          text not null default '',
  -- Câu trả lời mà người dùng cho là đúng hơn (dùng làm dữ liệu huấn luyện).
  corrected_text   text,
  created_at       timestamptz not null default timezone('utc', now()),
  updated_at       timestamptz not null default timezone('utc', now()),
  constraint artes_feedback_one_per_user unique (message_id, user_id),
  constraint artes_feedback_comment_len check (char_length(comment) <= 1000),
  constraint artes_feedback_corrected_len check (corrected_text is null or char_length(corrected_text) <= 20000)
);

create index if not exists artes_feedback_conv on public.artes_feedback (conversation_id);
create index if not exists artes_feedback_user_recent on public.artes_feedback (user_id, created_at desc);

drop trigger if exists artes_feedback_touch on public.artes_feedback;
create trigger artes_feedback_touch before update on public.artes_feedback
  for each row execute function public.artes_touch_updated_at();

alter table public.artes_feedback enable row level security;
