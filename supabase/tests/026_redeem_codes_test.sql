\set ON_ERROR_STOP 1
-- Chạy sau khi áp migration 001..026 trên DB thử (có 000_local_auth_storage_stub.sql).
-- Mỗi khẳng định sai sẽ ném lỗi và dừng test.
DO $$
DECLARE
  buyer  UUID := 'aaaaaaaa-0000-0000-0000-000000000001';
  newbie UUID := 'aaaaaaaa-0000-0000-0000-000000000002';
  other  UUID := 'aaaaaaaa-0000-0000-0000-000000000003';
  o1 UUID := 'bbbbbbbb-0000-0000-0000-000000000001';
  r JSONB; i INT; ssum INT; bal INT;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (buyer, 'buyer@x.vn'), (newbie, 'newbie@x.vn'), (other, 'other@x.vn');

  -- Buyer có một đơn đã thanh toán (gói nạp nhanh)
  INSERT INTO orders (id, user_id, pack_id, amount_vnd, credits, code, expires_at)
  VALUES (o1, buyer, 'pack_topup', 59000, 50, 'SNRED1', now() + interval '1 day');
  r := apply_sepay_payment('red-tx1', 59000, 'SNRED1', '{}'::jsonb);
  ASSERT r->>'status' = 'credited', 'T0 mua gói: ' || r::text;

  INSERT INTO redeem_codes (code, label, tokens, max_redemptions)
  VALUES ('CAMON2026', 'Tri ân khách cũ', 20, 2);

  -- T1: người chưa mua bị từ chối, nêu rõ lý do, KHÔNG được cộng token
  r := redeem_code(newbie, 'camon2026');
  ASSERT r->>'status' = 'not_eligible' AND r->>'requirement' = 'purchase', 'T1 ' || r::text;
  ASSERT get_user_credit_balance(newbie) = 0, 'T1 không được cộng token';
  RAISE NOTICE 'T1 chưa mua bị từ chối: %', r;

  -- T2: người đã mua nhận được; chuẩn hóa chữ thường, dấu gạch, khoảng trắng
  bal := get_user_credit_balance(buyer);
  r := redeem_code(buyer, ' camon-2026 ', '1.2.3.4');
  ASSERT r->>'status' = 'ok' AND (r->>'tokens')::int = 20, 'T2 ' || r::text;
  ASSERT get_user_credit_balance(buyer) = bal + 20, 'T2 số dư tăng 20';
  ASSERT (r->>'new_balance')::int = bal + 20, 'T2 new_balance';
  ASSERT EXISTS (SELECT 1 FROM credit_ledger WHERE user_id = buyer AND reason = 'redeem_code' AND delta = 20), 'T2 sổ cái';
  ASSERT EXISTS (SELECT 1 FROM token_grants WHERE user_id = buyer AND kind = 'redeem' AND remaining = 20 AND expires_at IS NULL), 'T2 grant';
  RAISE NOTICE 'T2 nhận thành công: %', r;

  -- T3: nhập lại cùng mã -> không nhận lần hai
  r := redeem_code(buyer, 'CAMON2026');
  ASSERT r->>'status' = 'already_redeemed', 'T3 ' || r::text;
  ASSERT get_user_credit_balance(buyer) = bal + 20, 'T3 số dư không đổi';

  -- T4: hết lượt (max 2): người thứ hai nhận được, người thứ ba bị từ chối
  INSERT INTO orders (user_id, pack_id, amount_vnd, credits, code, expires_at, status, paid_at)
  VALUES (other, 'pack_topup', 59000, 50, 'SNRED2', now() + interval '1 day', 'paid', now());
  r := redeem_code(other, 'CAMON2026');
  ASSERT r->>'status' = 'ok', 'T4a ' || r::text;
  INSERT INTO orders (user_id, pack_id, amount_vnd, credits, code, expires_at, status, paid_at)
  VALUES (newbie, 'pack_topup', 59000, 50, 'SNRED3', now() + interval '1 day', 'paid', now());
  r := redeem_code(newbie, 'CAMON2026');
  ASSERT r->>'status' = 'exhausted', 'T4b ' || r::text;
  ASSERT (SELECT redeemed_count FROM redeem_codes WHERE code = 'CAMON2026') = 2, 'T4 redeemed_count = 2';
  DELETE FROM orders WHERE code = 'SNRED3'; -- trả newbie về trạng thái chưa mua

  -- T5: mã sai nhiều lần -> khóa tạm, kể cả khi sau đó nhập mã đúng
  FOR i IN 1..5 LOOP
    r := redeem_code(newbie, 'SAI' || i);
    ASSERT r->>'status' = 'invalid', 'T5 lần ' || i || ': ' || r::text;
  END LOOP;
  r := redeem_code(newbie, 'CAMON2026');
  ASSERT r->>'status' = 'locked' AND (r->>'retry_after_seconds')::int BETWEEN 1 AND 900, 'T5 khóa: ' || r::text;
  RAISE NOTICE 'T5 khóa sau 5 lần sai: %', r;
  -- Hết cửa sổ 15 phút thì mở lại
  UPDATE redeem_attempts SET created_at = now() - interval '16 minutes' WHERE user_id = newbie;
  r := redeem_code(newbie, 'SAIAGAIN');
  ASSERT r->>'status' = 'invalid', 'T5 mở khóa sau 15 phút: ' || r::text;

  -- T6: giới hạn theo IP (20 lần sai / 15 phút), dù đổi tài khoản
  UPDATE redeem_settings SET max_failed_ip_per_15m = 3;
  FOR i IN 1..3 LOOP
    r := redeem_code(other, 'IP' || i, '9.9.9.9');
  END LOOP;
  r := redeem_code(buyer, 'XYZ123', '9.9.9.9');
  ASSERT r->>'status' = 'rate_limited', 'T6 ' || r::text;
  UPDATE redeem_settings SET max_failed_ip_per_15m = 20;

  -- T7: mã hết hạn, mã chưa tới ngày, mã bị thu hồi
  INSERT INTO redeem_codes (code, tokens, expires_at, starts_at) VALUES ('CUHETHAN', 5, now() - interval '1 hour', now() - interval '2 days');
  INSERT INTO redeem_codes (code, tokens, starts_at) VALUES ('SAPMO', 5, now() + interval '1 day');
  INSERT INTO redeem_codes (code, tokens, active) VALUES ('DATHUHOI', 5, false);
  ASSERT (redeem_code(buyer, 'CUHETHAN')->>'status') = 'expired', 'T7 hết hạn';
  ASSERT (redeem_code(buyer, 'SAPMO')->>'status') = 'invalid', 'T7 chưa tới ngày';
  ASSERT (redeem_code(buyer, 'DATHUHOI')->>'status') = 'invalid', 'T7 đã thu hồi';
  UPDATE redeem_attempts SET created_at = now() - interval '16 minutes' WHERE user_id = buyer;

  -- T8: mã công khai (không cần mua) + yêu cầu tuổi tài khoản
  INSERT INTO redeem_codes (code, tokens, require_purchase, min_account_age_hours) VALUES ('CHAOBAN', 5, false, 24);
  UPDATE redeem_attempts SET created_at = now() - interval '16 minutes' WHERE user_id = newbie;
  r := redeem_code(newbie, 'CHAOBAN');
  ASSERT r->>'status' = 'not_eligible' AND r->>'requirement' = 'account_age', 'T8a ' || r::text;
  UPDATE profiles SET created_at = now() - interval '2 days' WHERE id = newbie;
  r := redeem_code(newbie, 'CHAOBAN');
  ASSERT r->>'status' = 'ok', 'T8b người chưa mua vẫn nhận được mã công khai: ' || r::text;

  -- T9: yêu cầu gói cụ thể, tổng tiền tối thiểu
  INSERT INTO redeem_codes (code, tokens, allowed_pack_ids) VALUES ('CHIGOITV', 10, ARRAY['member_starter']);
  r := redeem_code(buyer, 'CHIGOITV');
  ASSERT r->>'status' = 'not_eligible' AND r->>'requirement' = 'pack', 'T9a ' || r::text;
  INSERT INTO redeem_codes (code, tokens, min_paid_vnd) VALUES ('KHACHLON', 10, 100000);
  r := redeem_code(buyer, 'KHACHLON');
  ASSERT r->>'status' = 'not_eligible' AND r->>'requirement' = 'min_spend' AND (r->>'have')::bigint = 59000, 'T9b ' || r::text;
  INSERT INTO redeem_codes (code, tokens, min_paid_orders) VALUES ('KHACHQUEN', 10, 3);
  r := redeem_code(buyer, 'KHACHQUEN');
  ASSERT r->>'status' = 'not_eligible' AND r->>'requirement' = 'min_orders', 'T9c ' || r::text;
  UPDATE redeem_attempts SET created_at = now() - interval '16 minutes' WHERE user_id = buyer;

  -- T10: yêu cầu gói thành viên còn hạn
  INSERT INTO redeem_codes (code, tokens, require_active_plan) VALUES ('CHICOGOI', 10, true);
  r := redeem_code(buyer, 'CHICOGOI');
  ASSERT r->>'status' = 'not_eligible' AND r->>'requirement' = 'plan', 'T10 ' || r::text;

  -- T11: token tặng có hạn dùng, hết hạn thì bị thu hồi đúng, sổ cái khớp grants
  INSERT INTO redeem_codes (code, tokens, token_valid_days) VALUES ('TANG14NGAY', 15, 14);
  UPDATE redeem_settings SET max_redeems_per_day = 10;
  bal := get_user_credit_balance(buyer);
  r := redeem_code(buyer, 'TANG14NGAY');
  ASSERT r->>'status' = 'ok' AND r->>'expires_at' IS NOT NULL, 'T11a ' || r::text;
  ASSERT EXISTS (SELECT 1 FROM token_grants WHERE user_id = buyer AND kind = 'redeem' AND amount = 15
                 AND expires_at BETWEEN now() + interval '13 days' AND now() + interval '15 days'), 'T11b hạn 14 ngày';
  UPDATE token_grants SET expires_at = now() - interval '1 minute' WHERE user_id = buyer AND kind = 'redeem' AND amount = 15;
  ASSERT refresh_token_balance(buyer) = bal, 'T11c token tặng hết hạn bị trừ lại';
  SELECT COALESCE(SUM(remaining), 0) INTO ssum FROM token_grants WHERE user_id = buyer;
  ASSERT ssum = get_user_credit_balance(buyer), 'T11d tổng grants = số dư sổ cái';

  -- T12: hạn mức nhận mỗi ngày
  UPDATE redeem_settings SET max_redeems_per_day = 1;
  INSERT INTO redeem_codes (code, tokens) VALUES ('MAKHAC1', 1), ('MAKHAC2', 1);
  r := redeem_code(buyer, 'MAKHAC1');
  ASSERT r->>'status' = 'daily_limit', 'T12 ' || r::text;
  UPDATE redeem_settings SET max_redeems_per_day = 10;

  -- T13: hạn mức trọn đời
  UPDATE redeem_settings SET max_redeems_lifetime = (SELECT count(*) FROM redeem_code_uses WHERE user_id = buyer);
  r := redeem_code(buyer, 'MAKHAC1');
  ASSERT r->>'status' = 'lifetime_limit', 'T13 ' || r::text;
  UPDATE redeem_settings SET max_redeems_lifetime = 20;

  -- T14: tài khoản không tồn tại
  ASSERT (redeem_code('cccccccc-0000-0000-0000-000000000009', 'CAMON2026')->>'status') = 'user_not_found', 'T14';

  -- T15: người dùng thường KHÔNG gọi được hàm / đọc bảng (chỉ service_role)
  ASSERT NOT has_function_privilege('authenticated', 'public.redeem_code(uuid,text,text)', 'EXECUTE'), 'T15 authenticated không được gọi redeem_code';
  ASSERT NOT has_function_privilege('anon', 'public.redeem_code(uuid,text,text)', 'EXECUTE'), 'T15 anon không được gọi redeem_code';
  ASSERT has_function_privilege('service_role', 'public.redeem_code(uuid,text,text)', 'EXECUTE'), 'T15 service_role được gọi';
  ASSERT NOT has_table_privilege('authenticated', 'public.redeem_codes', 'SELECT'), 'T15 authenticated không đọc được redeem_codes';
  ASSERT NOT has_table_privilege('anon', 'public.redeem_codes', 'SELECT'), 'T15 anon không đọc được redeem_codes';

  RAISE NOTICE 'TẤT CẢ TEST MÃ QUÀ TẶNG ĐẠT';
END $$;
