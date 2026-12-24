\set ON_ERROR_STOP 1
-- Kiểm thử migration 036: job kind 'video_translate' được chấp nhận và các kind cũ không bị ảnh hưởng.
DO $$
DECLARE
  u UUID := '66666666-6666-6666-6666-666666666666';
  r JSONB; jid UUID; k TEXT; raised BOOLEAN;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (u, 'vt@x.vn');
  PERFORM public.grant_tokens(u, 'topup', 50, NULL, 'test', 'test', 'vt', NULL);

  -- T1: job dịch video được tạo, trừ token, kind lưu đúng
  r := public.debit_and_create_job(u, 'Dịch video', '{"translate":{"inputKey":"admin/clip.mp4"}}'::jsonb, 1, 'qwen3-asr+qwen3.5-omni', 'video_translate');
  jid := (r->>'job_id')::uuid;
  SELECT kind INTO k FROM public.jobs WHERE id = jid;
  ASSERT k = 'video_translate', 'T1 kind phải là video_translate, thực tế: ' || coalesce(k, 'NULL');
  ASSERT (r->>'deducted')::int = 1, 'T1 phải trừ đúng 1 token';
  RAISE NOTICE 'T1 video_translate tạo được, job %', jid;

  -- T2: kind không hợp lệ vẫn bị từ chối
  raised := false;
  BEGIN
    PERFORM public.debit_and_create_job(u, 'x', '{}'::jsonb, 1, 'p', 'khong_co');
  EXCEPTION WHEN OTHERS THEN raised := SQLERRM LIKE 'INVALID_KIND%';
  END;
  ASSERT raised, 'T2 kind lạ phải bị INVALID_KIND';
  RAISE NOTICE 'T2 kind lạ bị từ chối';

  -- T3: các kind cũ vẫn được chấp nhận
  FOREACH k IN ARRAY ARRAY['minimal_ads', 'music'] LOOP
    r := public.debit_and_create_job(u, 'thử', '{}'::jsonb, 1, 'p', k);
    ASSERT (SELECT kind FROM public.jobs WHERE id = (r->>'job_id')::uuid) = k, 'T3 kind ' || k || ' phải còn hoạt động';
  END LOOP;
  RAISE NOTICE 'T3 minimal_ads và music vẫn hoạt động';

  -- T4: ràng buộc CHECK trên bảng chặn ghi trực tiếp kind lạ
  raised := false;
  BEGIN
    INSERT INTO public.jobs (user_id, status, prompt, options, credit_cost, provider, attempts, kind)
    VALUES (u, 'queued', 'x', '{}'::jsonb, 0, 'p', 0, 'khong_co');
  EXCEPTION WHEN check_violation THEN raised := true;
  END;
  ASSERT raised, 'T4 CHECK phải chặn kind lạ';
  RAISE NOTICE 'T4 CHECK chặn kind lạ';
  RAISE NOTICE 'PASS 036';
END $$;
