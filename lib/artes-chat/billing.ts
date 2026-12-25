import { getSupabaseAdmin } from '@/lib/supabase/server';
import { ARTES_BILLING } from '@/config/artes-billing';
import { ArtesError } from './errors';

/** Giữ một lượt trước khi làm việc tốn phí. Trả về mã lượt; admin không tính (null). */
export async function claimUsage(user: { id: string; role: string }, kind: 'chat' | 'voice'): Promise<string | null> {
  if (user.role === 'admin') return null;
  const { data, error } = await getSupabaseAdmin().rpc('artes_claim', {
    p_user_id: user.id,
    p_kind: kind,
    p_free_limit: kind === 'chat' ? ARTES_BILLING.freeChatPerDay : ARTES_BILLING.freeVoicePerDay,
    p_cost: kind === 'chat' ? ARTES_BILLING.tokensPerChat : 0,
  });
  if (error) {
    if (error.message.includes('INSUFFICIENT_CREDITS')) throw new ArtesError('insufficient_credits', 'no_credit', 402);
    if (error.message.includes('FREE_LIMIT')) throw new ArtesError('daily_limit', 'daily_limit', 429);
    console.error('[artes billing]', error.message);
    throw new ArtesError('internal', 'billing_failed', 500);
  }
  return (data as { id: string }).id;
}

export async function bindUsage(claimId: string | null, messageId: string): Promise<void> {
  if (!claimId) return;
  const { error } = await getSupabaseAdmin().from('artes_charges').update({ message_id: messageId }).eq('id', claimId);
  if (error) console.error('[artes billing bind]', error.message);
}

export async function releaseUsage(claimId: string | null): Promise<void> {
  if (!claimId) return;
  const { error } = await getSupabaseAdmin().rpc('artes_release', { p_id: claimId });
  if (error) console.error('[artes billing release]', error.message);
}

export async function freeChatLeft(userId: string): Promise<number> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const { count, error } = await getSupabaseAdmin()
    .from('artes_charges')
    .select('id', { count: 'exact', head: true })
    .match({ user_id: userId, kind: 'chat', day: today, cost: 0, released: false });
  if (error) throw new ArtesError('internal', 'quota_failed', 500);
  return Math.max(0, ARTES_BILLING.freeChatPerDay - (count ?? 0));
}
