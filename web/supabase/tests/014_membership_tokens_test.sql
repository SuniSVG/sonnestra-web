\set ON_ERROR_STOP 1
DO $$
DECLARE
  u UUID := '11111111-1111-1111-1111-111111111111';
  o1 UUID := '22222222-2222-2222-2222-222222222221';
  o2 UUID := '22222222-2222-2222-2222-222222222222';
  r JSONB; bal INT; ssum INT;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (u, 't@x.vn');
  -- Đơn 1: gói thành viên Khởi Đầu
  INSERT INTO orders (id,user_id,pack_id,amount_vnd,credits,code,expires_at)
  VALUES (o1,u,'member_starter',110000,80,'SNTEST1', now()+interval '1 day');
  r := apply_sepay_payment('tx1', 110000, 'SNTEST1', '{}'::jsonb);
  RAISE NOTICE 'T1 plan purchase -> %', r;
  bal := refresh_token_balance(u);
  RAISE NOTICE 'T1 balance (expect 100 = 80 main + 20 regen today): %', bal;

  -- Đơn 2: nạp thêm 60 token (không hết hạn)
  INSERT INTO orders (id,user_id,pack_id,amount_vnd,credits,code,expires_at)
  VALUES (o2,u,'pack_topup',30000,60,'SNTEST2', now()+interval '1 day');
  r := apply_sepay_payment('tx2', 30000, 'SNTEST2', '{}'::jsonb);
  RAISE NOTICE 'T2 topup -> %', r;
  RAISE NOTICE 'T2 balance (expect 160): %', refresh_token_balance(u);

  -- Giả lập 3 ngày trôi qua: lùi ngày hồi cuối 3 ngày, sync cấp bù 3*20 = 60
  UPDATE profiles SET plan_regen_date = public.today_vn() - 3 WHERE id = u;
  RAISE NOTICE 'T3 after 3 days catch-up (expect 220): %', refresh_token_balance(u);

  -- Trừ 50: phải lấy từ token gói (có hạn) trước, token nạp (60) còn nguyên
  PERFORM debit_and_create_job(u, 'p', '{}'::jsonb, 50, 'wan2.2', 'video');
  SELECT COALESCE(SUM(remaining),0) INTO ssum FROM token_grants WHERE user_id=u AND expires_at IS NULL;
  RAISE NOTICE 'T4 topup (non-expiring) remaining after debit 50 (expect 60): %', ssum;
  RAISE NOTICE 'T4 balance (expect 170): %', get_user_credit_balance(u);

  -- Hết hạn gói: lùi hạn về quá khứ => token gói bị hủy, chỉ còn token nạp
  UPDATE profiles SET plan_expires_at = now() - interval '1 minute' WHERE id = u;
  UPDATE token_grants SET expires_at = now() - interval '1 minute' WHERE user_id = u AND expires_at IS NOT NULL;
  RAISE NOTICE 'T5 after plan expiry (expect 60): %', refresh_token_balance(u);
  RAISE NOTICE 'T5 ledger has expired row: %', (SELECT count(*) FROM credit_ledger WHERE user_id=u AND reason='expired');

  -- Ledger phải khớp tổng grants
  SELECT COALESCE(SUM(remaining),0) INTO ssum FROM token_grants WHERE user_id=u;
  RAISE NOTICE 'CHECK grants sum=% ledger=%', ssum, get_user_credit_balance(u);

  -- Trừ quá số dư phải báo lỗi
  BEGIN
    PERFORM debit_and_create_job(u, 'p', '{}'::jsonb, 999, 'wan2.2', 'video');
    RAISE NOTICE 'T6 FAIL: no error';
  EXCEPTION WHEN others THEN RAISE NOTICE 'T6 insufficient ok: %', SQLERRM;
  END;

  -- Hoàn token job lỗi: tạo job rồi đánh dấu failed
  r := debit_and_create_job(u, 'p', '{}'::jsonb, 10, 'wan2.2', 'video');
  UPDATE jobs SET status='failed' WHERE id = (r->>'job_id')::uuid;
  RAISE NOTICE 'T7 refund -> %', refund_failed_job((r->>'job_id')::uuid, 'job_failed');
  RAISE NOTICE 'T7 balance back to 60 (expect 60): %', get_user_credit_balance(u);
END $$;
