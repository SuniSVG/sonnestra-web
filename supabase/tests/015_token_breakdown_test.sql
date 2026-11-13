\set ON_ERROR_STOP 1
DO $$
DECLARE u UUID := '44444444-4444-4444-4444-444444444444'; r JSONB; o UUID := '55555555-5555-5555-5555-555555555555';
BEGIN
  INSERT INTO auth.users (id,email) VALUES (u,'c@x.vn');
  INSERT INTO orders (id,user_id,pack_id,amount_vnd,credits,code,expires_at)
  VALUES (o,u,'member_creator',260000,200,'SNTEST3', now()+interval '1 day');
  PERFORM apply_sepay_payment('tx3', 260000, 'SNTEST3', '{}'::jsonb);
  r := get_token_breakdown(u);
  RAISE NOTICE 'C1 balance (expect 240): %', r->>'balance';
  RAISE NOTICE 'C2 permanent (expect 0): %', r->>'permanent';
  RAISE NOTICE 'C3 plan id/name: % / %', r->'plan'->>'id', r->'plan'->>'name';
  RAISE NOTICE 'C4 regen_today (expect 40): %', r->'plan'->>'regen_today';
  RAISE NOTICE 'C5 period_granted (expect 240) / period_remaining (expect 240): % / %', r->'plan'->>'period_granted', r->'plan'->>'period_remaining';
  RAISE NOTICE 'C6 planned_total (expect 1400): %', r->'plan'->>'planned_total';
  RAISE NOTICE 'C7 days_left (expect 30): %', r->'plan'->>'days_left';
  RAISE NOTICE 'C8 next_regen_at: %', r->'plan'->>'next_regen_at';
  -- trừ 100 rồi kiểm tra còn lại
  PERFORM debit_and_create_job(u,'p','{}'::jsonb,100,'wan2.2','video');
  r := get_token_breakdown(u);
  RAISE NOTICE 'C9 after debit 100 period_remaining (expect 140): %', r->'plan'->>'period_remaining';
END $$;
