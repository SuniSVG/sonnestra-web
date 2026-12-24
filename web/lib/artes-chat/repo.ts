import { createClient } from '@supabase/supabase-js';
import { ArtesError } from './errors';
import { STALE_MS, isInflight } from './status';
import type { ArtifactDTO, ConversationDTO, FeedbackDTO, MessageDTO, MessageStatus } from './types';
import type { ExtractedArtifact } from './artifacts';

/**
 * Truy cập database của Artes. Chỉ gọi từ route handler, sau khi đã xác thực.
 * Mọi hàm nhận userId và lọc theo user_id: không tin id hội thoại từ client.
 */

/**
 * Client service role dùng chung cho web (route) và worker (VPS). Chỉ đọc hai biến
 * Supabase, không kéo theo Next.js hay bộ kiểm tra env của site nên chạy độc lập được.
 */
function makeAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Thiếu SUPABASE_URL (hoặc NEXT_PUBLIC_SUPABASE_URL) hoặc SUPABASE_SECRET_KEY');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
let adminClient: ReturnType<typeof makeAdminClient> | null = null;
const db = () => (adminClient ??= makeAdminClient());


/** Ước tính token theo ký tự (bộ đếm dự án, không phải tokenizer của model). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}

type ConvRow = {
  id: string; title: string; is_pinned: boolean; message_count: number;
  last_message_at: string | null; updated_at: string; created_at: string;
};
type MsgRow = {
  id: string; seq: number; role: 'user' | 'assistant'; content: string; status: MessageStatus;
  error_code: string | null; latency_ms: number | null; tokens_in_est: number;
  tokens_out_est: number; replaces_id: string | null; created_at: string;
};
type ArtRow = {
  id: string; message_id: string | null; kind: 'code' | 'table'; title: string;
  language: string | null; content: string; created_at: string;
};

const toConv = (r: ConvRow): ConversationDTO => ({
  id: r.id,
  title: r.title,
  isPinned: r.is_pinned,
  messageCount: r.message_count,
  lastMessageAt: r.last_message_at,
  updatedAt: r.updated_at,
  createdAt: r.created_at,
});

const toMsg = (r: MsgRow): MessageDTO => ({
  id: r.id,
  seq: r.seq,
  role: r.role,
  content: r.content,
  status: r.status,
  errorCode: r.error_code,
  latencyMs: r.latency_ms,
  tokensInEst: r.tokens_in_est,
  tokensOutEst: r.tokens_out_est,
  replacesId: r.replaces_id,
  createdAt: r.created_at,
});

const toArt = (r: ArtRow): ArtifactDTO => ({
  id: r.id,
  messageId: r.message_id,
  kind: r.kind,
  title: r.title,
  language: r.language,
  content: r.content,
  createdAt: r.created_at,
});

/* ---------- Hội thoại ---------- */

export async function listConversations(
  userId: string,
  opts: { q?: string; archived?: boolean; limit: number },
): Promise<ConversationDTO[]> {
  let query = db()
    .from('artes_conversations')
    .select('id,title,is_pinned,message_count,last_message_at,updated_at,created_at')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .order('is_pinned', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(opts.limit);

  query = opts.archived ? query.not('archived_at', 'is', null) : query.is('archived_at', null);

  if (opts.q) {
    // Tìm trong tiêu đề, và trong nội dung tin nhắn (qua bảng tin).
    const ids = await searchConversationIds(userId, opts.q);
    const safe = opts.q.replace(/[%_,()]/g, ' ');
    query = ids.length
      ? query.or(`title.ilike.%${safe}%,id.in.(${ids.join(',')})`)
      : query.ilike('title', `%${safe}%`);
  }

  const { data, error } = await query;
  if (error) throw new ArtesError('internal', error.message, 500);
  return (data as ConvRow[]).map(toConv);
}

async function searchConversationIds(userId: string, q: string): Promise<string[]> {
  const { data, error } = await db()
    .from('artes_messages')
    .select('conversation_id')
    .eq('user_id', userId)
    .textSearch('content', q.trim().split(/\s+/).join(' & '), { config: 'simple', type: 'plain' })
    .limit(200);
  if (error) return [];
  return Array.from(new Set((data ?? []).map((r: { conversation_id: string }) => r.conversation_id)));
}

export async function createConversation(userId: string, title?: string): Promise<ConversationDTO> {
  const { data, error } = await db()
    .from('artes_conversations')
    .insert({ user_id: userId, title: title || 'Cuộc trò chuyện mới' })
    .select('id,title,is_pinned,message_count,last_message_at,updated_at,created_at')
    .single();
  if (error || !data) throw new ArtesError('internal', error?.message ?? 'insert failed', 500);
  return toConv(data as ConvRow);
}

export async function getConversation(userId: string, id: string): Promise<ConversationDTO | null> {
  const { data } = await db()
    .from('artes_conversations')
    .select('id,title,is_pinned,message_count,last_message_at,updated_at,created_at')
    .eq('id', id)
    .eq('user_id', userId)
    .is('deleted_at', null)
    .maybeSingle();
  return data ? toConv(data as ConvRow) : null;
}

export async function updateConversation(
  userId: string,
  id: string,
  patch: { title?: string; isPinned?: boolean; archived?: boolean },
): Promise<ConversationDTO | null> {
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.isPinned !== undefined) row.is_pinned = patch.isPinned;
  if (patch.archived !== undefined) row.archived_at = patch.archived ? new Date().toISOString() : null;

  const { data } = await db()
    .from('artes_conversations')
    .update(row)
    .eq('id', id)
    .eq('user_id', userId)
    .is('deleted_at', null)
    .select('id,title,is_pinned,message_count,last_message_at,updated_at,created_at')
    .maybeSingle();
  return data ? toConv(data as ConvRow) : null;
}

/** Xóa mềm: giữ dữ liệu, ẩn khỏi mọi truy vấn. */
export async function softDeleteConversation(userId: string, id: string): Promise<boolean> {
  const { data } = await db()
    .from('artes_conversations')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', userId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle();
  return !!data;
}

/* ---------- Tin nhắn ---------- */

export async function listMessages(userId: string, conversationId: string): Promise<MessageDTO[]> {
  const { data, error } = await db()
    .from('artes_messages')
    .select('id,seq,role,content,status,error_code,latency_ms,tokens_in_est,tokens_out_est,replaces_id,created_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .neq('status', 'superseded')
    .order('seq', { ascending: true });
  if (error) throw new ArtesError('internal', error.message, 500);
  // Function bị cắt giữa chừng (Netlify) thì tin có thể kẹt ở "streaming".
  // Quá STALE_MS thì hiển thị là lỗi để người dùng bấm thử lại.
  const now = Date.now();
  return (data as MsgRow[]).map((r) => {
    const stale = isInflight(r.status) && now - new Date(r.created_at).getTime() > STALE_MS;
    return toMsg(stale ? { ...r, status: 'error', error_code: 'upstream_timeout' } : r);
  });
}

/** Cấp seq nguyên tử và kiểm tra quyền (hàm SQL artes_allocate_seq). */
export async function allocateSeq(userId: string, conversationId: string): Promise<number> {
  const { data, error } = await db().rpc('artes_allocate_seq', {
    p_conversation: conversationId,
    p_user: userId,
  });
  if (error) {
    if (error.code === 'P0002') throw new ArtesError('not_found', 'conversation_not_found', 404);
    throw new ArtesError('internal', error.message, 500);
  }
  return data as number;
}

export async function insertMessage(row: {
  userId: string;
  conversationId: string;
  seq: number;
  role: 'user' | 'assistant';
  content: string;
  status: MessageStatus;
  parentId?: string | null;
  replacesId?: string | null;
  tokensInEst?: number;
  attachments?: Array<{ id: string; name: string; size: number; mime: string }>;
}): Promise<string> {
  const { data, error } = await db()
    .from('artes_messages')
    .insert({
      user_id: row.userId,
      conversation_id: row.conversationId,
      seq: row.seq,
      role: row.role,
      content: row.content,
      status: row.status,
      parent_id: row.parentId ?? null,
      replaces_id: row.replacesId ?? null,
      tokens_in_est: row.tokensInEst ?? 0,
      attachments: row.attachments ?? [],
    })
    .select('id')
    .single();
  if (error || !data) throw new ArtesError('internal', error?.message ?? 'insert failed', 500);
  return (data as { id: string }).id;
}

/**
 * Ghi kết quả cuối của một tin trợ lý. Chỉ ghi khi tin vẫn đang pending/streaming,
 * nên câu trả lời đến muộn sau khi người dùng đã bấm dừng hoặc sửa tin sẽ bị bỏ.
 * Trả true khi thực sự ghi.
 */
export async function finishMessage(
  userId: string,
  messageId: string,
  patch: { content: string; status: MessageStatus; errorCode?: string | null; latencyMs?: number },
): Promise<boolean> {
  const { data } = await db()
    .from('artes_messages')
    .update({
      content: patch.content,
      status: patch.status,
      error_code: patch.errorCode ?? null,
      latency_ms: patch.latencyMs ?? null,
      tokens_out_est: estimateTokens(patch.content),
    })
    .eq('id', messageId)
    .eq('user_id', userId)
    .in('status', ['pending', 'streaming'])
    .select('id')
    .maybeSingle();
  return !!data;
}

/**
 * Lịch sử gửi cho model: các cặp user/assistant đã hoàn tất, bỏ tin lỗi và
 * tin đã thay thế. Cắt theo số lượt và tổng ký tự (giữ phần mới nhất).
 */
export async function loadHistoryPairs(
  userId: string,
  conversationId: string,
  maxTurns: number,
  maxChars: number,
  beforeSeq?: number,
): Promise<{ user: string; assistant: string }[]> {
  let q = db()
    .from('artes_messages')
    .select('seq,role,content,status')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .in('status', ['complete', 'stopped', 'truncated'])
    .order('seq', { ascending: false })
    .limit(maxTurns * 4);
  if (beforeSeq !== undefined) q = q.lt('seq', beforeSeq);

  const { data, error } = await q;
  if (error) throw new ArtesError('internal', error.message, 500);

  const rows = ((data ?? []) as { seq: number; role: string; content: string }[]).reverse();
  const pairs: { user: string; assistant: string }[] = [];
  let pendingUser: string | null = null;
  for (const r of rows) {
    if (r.role === 'user') pendingUser = r.content;
    else if (pendingUser !== null && r.content.trim()) {
      pairs.push({ user: pendingUser, assistant: r.content });
      pendingUser = null;
    }
  }

  const kept: { user: string; assistant: string }[] = [];
  let chars = 0;
  for (let i = pairs.length - 1; i >= 0 && kept.length < maxTurns; i--) {
    chars += pairs[i].user.length + pairs[i].assistant.length;
    if (chars > maxChars) break;
    kept.unshift(pairs[i]);
  }
  return kept;
}

/** Tạo lại: đánh dấu câu trả lời gần nhất là superseded (vẫn giữ trong DB). */
export async function supersedeLastAssistant(
  userId: string,
  conversationId: string,
): Promise<{
  userText: string; userSeq: number; userMessageId: string;
  supersededId: string; supersededSeq: number; supersededContent: string;
} | null> {
  const { data } = await db()
    .from('artes_messages')
    .select('id,seq,role,content,status')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .neq('status', 'superseded')
    .order('seq', { ascending: false })
    .limit(2);
  const rows = (data ?? []) as { id: string; seq: number; role: string; content: string; status: string }[];
  const last = rows[0];
  if (!last || last.role !== 'assistant') return null;
  const userRow = rows[1];
  if (!userRow || userRow.role !== 'user') return null;

  await db().from('artes_messages').update({ status: 'superseded' }).eq('id', last.id).eq('user_id', userId);
  return { userText: userRow.content, userSeq: userRow.seq, userMessageId: userRow.id,
    supersededId: last.id, supersededSeq: last.seq, supersededContent: last.content };
}

/* ---------- Bảng (artifacts) ---------- */

export async function listArtifacts(userId: string, conversationId: string): Promise<ArtifactDTO[]> {
  const { data: visible, error: vErr } = await db()
    .from('artes_messages')
    .select('id')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .neq('status', 'superseded');
  if (vErr) throw new ArtesError('internal', vErr.message, 500);
  const shown = new Set(((visible ?? []) as { id: string }[]).map((r) => r.id));
  if (shown.size === 0) return [];

  // Lọc trong bộ nhớ: tránh URL dài khi hội thoại có nhiều tin.
  const { data, error } = await db()
    .from('artes_artifacts')
    .select('id,message_id,kind,title,language,content,created_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw new ArtesError('internal', error.message, 500);
  return (data as ArtRow[]).filter((r) => r.message_id && shown.has(r.message_id)).map(toArt);
}

export async function saveArtifacts(
  userId: string,
  conversationId: string,
  messageId: string,
  items: ExtractedArtifact[],
): Promise<number> {
  if (items.length === 0) return 0;
  const { error } = await db().from('artes_artifacts').insert(
    items.map((a, position) => ({
      user_id: userId,
      conversation_id: conversationId,
      message_id: messageId,
      kind: a.kind,
      title: a.title,
      language: a.language,
      content: a.content,
      position,
    })),
  );
  if (error) return 0; // không làm hỏng lượt chat vì panel Bảng
  return items.length;
}

/* ---------- Công việc của worker ---------- */

export interface Job {
  userId: string;
  conversationId: string;
  assistantId: string;
  assistantSeq: number;
  userMessageId: string;
  userSeq: number;
  userText: string;
}

/** Lấy công việc từ tin trợ lý đang chờ. Trả null nếu không còn ở trạng thái pending. */
export async function getJob(assistantId: string): Promise<Job | null> {
  const { data: a, error: aErr } = await db()
    .from('artes_messages')
    .select('id,conversation_id,user_id,status,parent_id,seq')
    .eq('id', assistantId)
    .eq('role', 'assistant')
    .maybeSingle();
  // Lỗi database phải nổi lên, không được coi như "không có job" (tin sẽ kẹt ở pending).
  if (aErr) throw new Error(`getJob: ${aErr.message}`);
  if (!a || a.status !== 'pending' || !a.parent_id) return null;

  const { data: u, error: uErr } = await db()
    .from('artes_messages')
    .select('seq,content,role')
    .eq('id', a.parent_id)
    .maybeSingle();
  if (uErr) throw new Error(`getJob(parent): ${uErr.message}`);
  if (!u || u.role !== 'user') return null;

  return {
    userId: a.user_id as string,
    conversationId: a.conversation_id as string,
    assistantId,
    assistantSeq: a.seq as number,
    userMessageId: a.parent_id as string,
    userSeq: u.seq as number,
    userText: u.content as string,
  };
}

/** Chiếm công việc: pending → streaming. Chỉ một worker thắng, tránh chạy trùng. */
/**
 * Đưa một tin đang chờ về trạng thái lỗi, chỉ khi nó vẫn đang pending/streaming.
 * Không cần userId vì id đã được worker kiểm tra là UUID. Trả true khi thực sự ghi.
 */
export async function markFailedIfInflight(assistantId: string, errorCode: string): Promise<boolean> {
  const { data } = await db()
    .from('artes_messages')
    .update({ status: 'error', error_code: errorCode, content: '' })
    .eq('id', assistantId)
    .in('status', ['pending', 'streaming'])
    .select('id')
    .maybeSingle();
  return !!data;
}

/**
 * Các tin trợ lý đang chờ, mới nhất trong maxAgeMs. Worker trên VPS dùng để tự lấy việc.
 * Không tự claim: runJob gọi claimJob (UPDATE có điều kiện), nên chạy trùng cũng an toàn.
 */
export async function listPendingAssistantIds(maxAgeMs: number, limit: number): Promise<string[]> {
  const since = new Date(Date.now() - maxAgeMs).toISOString();
  const { data, error } = await db()
    .from('artes_messages')
    .select('id')
    .eq('role', 'assistant')
    .eq('status', 'pending')
    .gte('created_at', since)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) throw new Error(`listPendingAssistantIds: ${error.message}`);
  return ((data ?? []) as { id: string }[]).map((r) => r.id);
}

export async function claimJob(assistantId: string): Promise<boolean> {
  const { data, error } = await db()
    .from('artes_messages')
    .update({ status: 'streaming' })
    .eq('id', assistantId)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle();
  if (error) throw new Error(`claimJob: ${error.message}`);
  return !!data;
}

/* ---------- Sửa, dừng, phản hồi ---------- */

export interface SupersededRow {
  id: string;
  seq: number;
  role: string;
  content: string;
  parent_id: string | null;
}

/**
 * Sửa một tin người dùng: tin đó và mọi tin sau nó được đánh dấu superseded
 * (vẫn giữ trong DB để huấn luyện). Chỉ sửa tin đã hoàn tất.
 */
export async function prepareEdit(
  userId: string,
  conversationId: string,
  messageId: string,
): Promise<{ seq: number; superseded: SupersededRow[] } | null> {
  const { data: target } = await db()
    .from('artes_messages')
    .select('id,seq,role,status')
    .eq('id', messageId)
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .maybeSingle();
  if (!target || target.role !== 'user' || target.status !== 'complete') return null;

  const { data, error } = await db()
    .from('artes_messages')
    .update({ status: 'superseded' })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .gte('seq', target.seq as number)
    .neq('status', 'superseded')
    .select('id,seq,role,content,parent_id');
  if (error) throw new ArtesError('internal', error.message, 500);
  return { seq: target.seq as number, superseded: (data ?? []) as SupersededRow[] };
}

export interface StoppedRow {
  id: string;
  conversationId: string;
  seq: number;
  content: string;
  parentId: string | null;
}

/** Dừng một tin trợ lý đang chờ/đang sinh. Trả null nếu tin đã xong hoặc không thuộc người dùng. */
export async function stopMessage(userId: string, messageId: string): Promise<StoppedRow | null> {
  const { data } = await db()
    .from('artes_messages')
    .update({ status: 'stopped' })
    .eq('id', messageId)
    .eq('user_id', userId)
    .eq('role', 'assistant')
    .in('status', ['pending', 'streaming'])
    .select('id,conversation_id,seq,content,parent_id')
    .maybeSingle();
  if (!data) return null;
  const row = data as { id: string; conversation_id: string; seq: number; content: string; parent_id: string | null };
  return {
    id: row.id,
    conversationId: row.conversation_id,
    seq: row.seq,
    content: row.content,
    parentId: row.parent_id,
  };
}

type FbRow = {
  message_id: string;
  rating: 'like' | 'dislike';
  reasons: string[];
  comment: string;
  corrected_text: string | null;
  updated_at: string;
};

const toFeedback = (r: FbRow): FeedbackDTO => ({
  messageId: r.message_id,
  rating: r.rating,
  reasons: r.reasons as FeedbackDTO['reasons'],
  comment: r.comment,
  correctedText: r.corrected_text,
  updatedAt: r.updated_at,
});

/** Tin trợ lý của người dùng (để kiểm tra trước khi nhận phản hồi). */
export async function getOwnAssistantMessage(
  userId: string,
  messageId: string,
): Promise<{ id: string; conversationId: string; status: MessageStatus } | null> {
  const { data } = await db()
    .from('artes_messages')
    .select('id,conversation_id,status,role')
    .eq('id', messageId)
    .eq('user_id', userId)
    .maybeSingle();
  if (!data || data.role !== 'assistant') return null;
  return { id: data.id as string, conversationId: data.conversation_id as string, status: data.status as MessageStatus };
}

export async function upsertFeedback(
  userId: string,
  conversationId: string,
  messageId: string,
  fb: { rating: 'like' | 'dislike'; reasons: string[]; comment: string; correctedText: string | null },
): Promise<FeedbackDTO> {
  const { data, error } = await db()
    .from('artes_feedback')
    .upsert(
      {
        message_id: messageId,
        conversation_id: conversationId,
        user_id: userId,
        rating: fb.rating,
        reasons: fb.reasons,
        comment: fb.comment,
        corrected_text: fb.correctedText,
      },
      { onConflict: 'message_id,user_id' },
    )
    .select('message_id,rating,reasons,comment,corrected_text,updated_at')
    .single();
  if (error || !data) throw new ArtesError('internal', error?.message ?? 'feedback upsert failed', 500);
  return toFeedback(data as FbRow);
}

export async function deleteFeedback(userId: string, messageId: string): Promise<boolean> {
  const { data } = await db()
    .from('artes_feedback')
    .delete()
    .eq('message_id', messageId)
    .eq('user_id', userId)
    .select('message_id')
    .maybeSingle();
  return !!data;
}

export async function listFeedback(userId: string, conversationId: string): Promise<FeedbackDTO[]> {
  const { data, error } = await db()
    .from('artes_feedback')
    .select('message_id,rating,reasons,comment,corrected_text,updated_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
  if (error) throw new ArtesError('internal', error.message, 500);
  return (data as FbRow[]).map(toFeedback);
}

