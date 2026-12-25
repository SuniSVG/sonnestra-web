-- Phí chat Artes: mỗi ngày (giờ VN) có lượt miễn phí, hết lượt thì trừ token.
CREATE TABLE IF NOT EXISTS public.artes_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('chat', 'voice')),
  day DATE NOT NULL DEFAULT public.today_vn(),
  cost INTEGER NOT NULL CHECK (cost >= 0),
  message_id UUID,
  released BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS artes_charges_user_day ON public.artes_charges (user_id, kind, day);
CREATE INDEX IF NOT EXISTS artes_charges_message ON public.artes_charges (message_id);
ALTER TABLE public.artes_charges ENABLE ROW LEVEL SECURITY;  -- không policy: chỉ máy chủ đọc/ghi

-- p_cost = 0 nghĩa là hết lượt miễn phí thì chặn luôn (dùng cho giọng nói).
CREATE OR REPLACE FUNCTION public.artes_claim(p_user_id UUID, p_kind TEXT, p_free_limit INTEGER, p_cost INTEGER)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_used INTEGER; v_cost INTEGER := 0; v_balance INTEGER; v_id UUID;
BEGIN
  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;  -- chặn gửi song song
  IF NOT FOUND THEN RAISE EXCEPTION 'USER_NOT_FOUND'; END IF;
  SELECT count(*) INTO v_used FROM public.artes_charges
  WHERE user_id = p_user_id AND kind = p_kind AND day = public.today_vn() AND cost = 0 AND NOT released;
  IF v_used >= p_free_limit THEN
    IF p_cost < 1 THEN RAISE EXCEPTION 'FREE_LIMIT'; END IF;
    PERFORM public.sync_membership_locked(p_user_id);
    v_balance := public.get_user_credit_balance(p_user_id);
    IF v_balance < p_cost THEN RAISE EXCEPTION 'INSUFFICIENT_CREDITS'; END IF;
    PERFORM public.consume_tokens(p_user_id, p_cost);
    v_cost := p_cost;
  END IF;
  INSERT INTO public.artes_charges (user_id, kind, cost) VALUES (p_user_id, p_kind, v_cost) RETURNING id INTO v_id;
  IF v_cost > 0 THEN
    INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, ref_type, ref_id)
    VALUES (p_user_id, -v_cost, v_balance - v_cost, 'artes_chat', 'artes_charge', v_id::text);
  END IF;
  RETURN jsonb_build_object('id', v_id, 'cost', v_cost);
END $$;

CREATE OR REPLACE FUNCTION public.artes_release(p_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v RECORD;
BEGIN
  UPDATE public.artes_charges SET released = true WHERE id = p_id AND NOT released RETURNING * INTO v;
  IF FOUND AND v.cost > 0 THEN
    PERFORM 1 FROM public.profiles WHERE id = v.user_id FOR UPDATE;
    PERFORM public.grant_tokens(v.user_id, 'refund', v.cost, NULL, 'artes_chat_refund', 'artes_charge', p_id::text, NULL);
  END IF;
END $$;

-- Máy chủ/worker báo lỗi mà chưa có chữ nào trả lời thì trả lại lượt hoặc token.
CREATE OR REPLACE FUNCTION public.artes_release_on_error()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.artes_release(id) FROM public.artes_charges WHERE message_id = NEW.id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS artes_release_on_error ON public.artes_messages;
CREATE TRIGGER artes_release_on_error AFTER UPDATE OF status ON public.artes_messages
FOR EACH ROW WHEN (NEW.status = 'error' AND OLD.status IN ('pending', 'streaming') AND NEW.content = '')
EXECUTE FUNCTION public.artes_release_on_error();

REVOKE ALL ON public.artes_charges FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.artes_claim(UUID, TEXT, INTEGER, INTEGER), public.artes_release(UUID), public.artes_release_on_error() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.artes_claim(UUID, TEXT, INTEGER, INTEGER), public.artes_release(UUID) TO service_role;
