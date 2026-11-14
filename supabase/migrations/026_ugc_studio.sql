-- ========================================================
-- Migration 026: AI UGC. Một "lượt chạy" (run) trả 100 token khi bắt đầu.
-- Mỗi video trong lượt được trừ lúc bắt đầu: 20 token cho mỗi 5 giây (làm tròn lên).
-- Trừ và hoàn token đi qua consume_tokens / grant_tokens và sổ cái credit_ledger,
-- giống hệt luồng job hiện có, nên số dư luôn khớp.
-- Chỉ server (service role) truy cập các bảng này: bật RLS, không tạo policy.
-- ========================================================

create table if not exists public.ugc_runs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  is_demo     boolean not null default false,
  start_fee   integer not null default 0 check (start_fee >= 0),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now()
);
create index if not exists ugc_runs_user_idx on public.ugc_runs (user_id, created_at desc);
alter table public.ugc_runs enable row level security;

create table if not exists public.ugc_videos (
  id           uuid primary key default gen_random_uuid(),
  run_id       uuid not null references public.ugc_runs(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  prompt_id    text not null check (char_length(prompt_id) between 1 and 40),
  title        text not null check (char_length(title) between 1 and 120),
  prompt       text not null check (char_length(prompt) between 10 and 1200),
  duration_sec integer not null check (duration_sec in (5, 10, 15, 20)),
  credit_cost  integer not null default 0 check (credit_cost >= 0),
  status       text not null default 'charged'
                 check (status in ('charged', 'dispatched', 'ready', 'failed', 'refunded')),
  is_demo      boolean not null default false,
  demo_src     text,
  output_key   text,
  error        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists ugc_videos_run_idx on public.ugc_videos (run_id);
create index if not exists ugc_videos_user_idx on public.ugc_videos (user_id, created_at desc);
alter table public.ugc_videos enable row level security;

-- Bắt đầu lượt: trừ phí mở lượt, không tạo video nào.
create or replace function public.ugc_start_run(p_user_id uuid, p_fee integer)
returns jsonb as $$
declare
  v_balance integer;
  v_run_id uuid;
begin
  perform 1 from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'USER_NOT_FOUND';
  end if;

  perform public.sync_membership_locked(p_user_id);
  v_balance := public.get_user_credit_balance(p_user_id);

  if p_fee > 0 then
    if v_balance < p_fee then
      raise exception 'INSUFFICIENT_CREDITS: current balance is %, required is %', v_balance, p_fee;
    end if;
    perform public.consume_tokens(p_user_id, p_fee);
    v_balance := v_balance - p_fee;
  end if;

  insert into public.ugc_runs (user_id, is_demo, start_fee)
  values (p_user_id, p_fee = 0, p_fee)
  returning id into v_run_id;

  if p_fee > 0 then
    insert into public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
    values (p_user_id, -p_fee, v_balance, 'ugc_run_start', 'ugc_run', v_run_id::text);
  end if;

  return jsonb_build_object('run_id', v_run_id, 'new_balance', v_balance);
end;
$$ language plpgsql security definer set search_path = public;

-- Bắt đầu một video trong lượt: trừ token theo thời lượng rồi ghi video ở trạng thái charged.
create or replace function public.ugc_charge_video(
  p_user_id uuid,
  p_run_id uuid,
  p_prompt_id text,
  p_title text,
  p_prompt text,
  p_duration integer,
  p_cost integer
)
returns jsonb as $$
declare
  v_balance integer;
  v_video_id uuid;
  v_run record;
begin
  select * into v_run from public.ugc_runs where id = p_run_id for update;
  if not found or v_run.user_id <> p_user_id then
    raise exception 'RUN_NOT_FOUND';
  end if;
  if v_run.status <> 'open' then
    raise exception 'RUN_CLOSED';
  end if;

  perform 1 from public.profiles where id = p_user_id for update;
  perform public.sync_membership_locked(p_user_id);
  v_balance := public.get_user_credit_balance(p_user_id);

  if v_run.is_demo then
    p_cost := 0;
  elsif v_balance < p_cost then
    raise exception 'INSUFFICIENT_CREDITS: current balance is %, required is %', v_balance, p_cost;
  end if;

  if p_cost > 0 then
    perform public.consume_tokens(p_user_id, p_cost);
    v_balance := v_balance - p_cost;
  end if;

  insert into public.ugc_videos (run_id, user_id, prompt_id, title, prompt, duration_sec, credit_cost, status, is_demo)
  values (p_run_id, p_user_id, p_prompt_id, p_title, p_prompt, p_duration, p_cost, 'charged', v_run.is_demo)
  returning id into v_video_id;

  if p_cost > 0 then
    insert into public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
    values (p_user_id, -p_cost, v_balance, 'ugc_video', 'ugc_video', v_video_id::text);
  end if;

  return jsonb_build_object('video_id', v_video_id, 'new_balance', v_balance, 'cost', p_cost);
end;
$$ language plpgsql security definer set search_path = public;

-- Hoàn token cho video không gửi được lên VPS hoặc VPS báo lỗi. Chỉ hoàn một lần.
create or replace function public.ugc_refund_video(p_video_id uuid, p_reason text)
returns jsonb as $$
declare
  v_video record;
  v_new_balance integer;
begin
  select * into v_video from public.ugc_videos where id = p_video_id for update;
  if not found then
    raise exception 'VIDEO_NOT_FOUND';
  end if;

  if v_video.status = 'refunded' or v_video.credit_cost = 0 then
    return jsonb_build_object('refunded', 0, 'message', 'NOTHING_TO_REFUND');
  end if;
  if v_video.status not in ('charged', 'dispatched', 'failed') then
    raise exception 'VIDEO_NOT_REFUNDABLE';
  end if;

  perform 1 from public.profiles where id = v_video.user_id for update;
  update public.ugc_videos set status = 'refunded', error = p_reason, updated_at = now() where id = p_video_id;

  v_new_balance := public.grant_tokens(
    v_video.user_id, 'refund', v_video.credit_cost, null,
    p_reason, 'ugc_video', p_video_id::text, null
  );

  return jsonb_build_object('refunded', v_video.credit_cost, 'new_balance', v_new_balance);
end;
$$ language plpgsql security definer set search_path = public;

revoke all on function public.ugc_start_run(uuid, integer) from public, anon, authenticated;
revoke all on function public.ugc_charge_video(uuid, uuid, text, text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.ugc_refund_video(uuid, text) from public, anon, authenticated;
grant execute on function public.ugc_start_run(uuid, integer) to service_role;
grant execute on function public.ugc_charge_video(uuid, uuid, text, text, text, integer, integer) to service_role;
grant execute on function public.ugc_refund_video(uuid, text) to service_role;
