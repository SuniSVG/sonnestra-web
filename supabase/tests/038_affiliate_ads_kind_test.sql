\set ON_ERROR_STOP 1
-- Kiểm thử migration 038: job kind 'affiliate_ads' được chấp nhận; kind lạ và các kind cũ không bị ảnh hưởng.
DO $$
DECLARE
  u UUID := '88888888-8888-8888-8888-888888888888';
  r JSONB; jid UUID; k TEXT; raised BOOLEAN;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (u, 'af@x.vn');
  PERFORM public.grant_tokens(u, 'topup', 50, NULL, 'test', 'test', 'af', NULL);

  -- T1: job affiliate được tạo, trừ token, kind lưu đúng
  r := public.debit_and_create_job(u, 'Kem dưỡng này rất tốt', '{"affiliate":{"durationSec":5}}'::jsonb, 2, 'pika-h3-flex', 'affiliate_ads');
  jid := (r->>'job_id')::uuid;
  ASSERT (SELECT kind FROM public.jobs WHERE id = jid) = 'affiliate_ads', 'T1 kind phải là affiliate_ads';
  ASSERT (r->>'deducted')::int = 2, 'T1 phải trừ đúng 2 token';
  RAISE NOTICE 'T1 affiliate_ads tạo được, job %', jid;

  -- T2: kind không hợp lệ vẫn bị từ chối
  raised := false;
  BEGIN
    PERFORM public.debit_and_create_job(u, 'x', '{}'::jsonb, 1, 'p', 'khong_co');
  EXCEPTION WHEN OTHERS THEN raised := SQLERRM LIKE 'INVALID_KIND%';
  END;
  ASSERT raised, 'T2 kind lạ phải bị INVALID_KIND';

  -- T3: các kind cũ vẫn hoạt động
  FOREACH k IN ARRAY ARRAY['minimal_ads', 'music', 'video_translate'] LOOP
    r := public.debit_and_create_job(u, 'thử', '{}'::jsonb, 1, 'p', k);
    ASSERT (SELECT kind FROM public.jobs WHERE id = (r->>'job_id')::uuid) = k, 'T3 kind ' || k || ' phải còn hoạt động';
  END LOOP;

  -- T4: CHECK trên bảng chặn ghi trực tiếp kind lạ
  raised := false;
  BEGIN
    INSERT INTO public.jobs (user_id, status, prompt, options, credit_cost, provider, attempts, kind)
    VALUES (u, 'queued', 'x', '{}'::jsonb, 0, 'p', 0, 'khong_co');
  EXCEPTION WHEN check_violation THEN raised := true;
  END;
  ASSERT raised, 'T4 CHECK phải chặn kind lạ';
  RAISE NOTICE 'PASS 038';
END $$;
