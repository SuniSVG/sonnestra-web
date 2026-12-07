import { getSupabaseAdmin } from '../supabase/server';
import { env } from '../env';
import {
  COMMENTS_PAGE_LIMIT,
  VIDEO_LIST_LIMIT,
  commentAuthorName,
  toPublicVideo,
  type PublicVideo,
  type PublicVideoComment,
  type PublicVideoRow,
} from './contract';

const VIDEO_COLUMNS = 'id, title, description, storage_key, duration_seconds, like_count, comment_count, created_at';

/** Danh sách video đã đăng, mới nhất trước. liked lấy từ userId nếu có đăng nhập. */
export async function listPublicVideos(userId: string | null): Promise<PublicVideo[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('public_videos')
    .select(VIDEO_COLUMNS)
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(VIDEO_LIST_LIMIT);
  if (error) throw new Error(`Không tải được danh sách video: ${error.message}`);

  const rows = (data ?? []) as PublicVideoRow[];
  const likedIds = await likedVideoIds(userId, rows.map((r) => r.id));
  return rows.map((r) => toPublicVideo(r, likedIds.has(r.id), env.MEDIA_BASE_URL));
}

/** Một video đã đăng, hoặc null nếu không có / đã gỡ. */
export async function getPublicVideo(id: string, userId: string | null): Promise<PublicVideo | null> {
  const { data, error } = await getSupabaseAdmin()
    .from('public_videos')
    .select(VIDEO_COLUMNS)
    .eq('id', id)
    .eq('published', true)
    .maybeSingle();
  if (error) throw new Error(`Không tải được video: ${error.message}`);
  if (!data) return null;

  const likedIds = await likedVideoIds(userId, [id]);
  return toPublicVideo(data as PublicVideoRow, likedIds.has(id), env.MEDIA_BASE_URL);
}

/** Video còn hiển thị (đã đăng). Dùng trước khi ghi like hoặc bình luận. */
export async function videoIsPublished(id: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from('public_videos')
    .select('id')
    .eq('id', id)
    .eq('published', true)
    .maybeSingle();
  if (error) throw new Error(`Không kiểm tra được video: ${error.message}`);
  return !!data;
}

/** Bình luận hiển thị (không bị ẩn), cũ trước. Chỉ lấy tên hiển thị, không lấy email. */
export async function listComments(videoId: string, viewerId: string | null): Promise<PublicVideoComment[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('public_video_comments')
    .select('id, body, user_id, created_at')
    .eq('video_id', videoId)
    .eq('hidden', false)
    .order('created_at', { ascending: true })
    .limit(COMMENTS_PAGE_LIMIT);
  if (error) throw new Error(`Không tải được bình luận: ${error.message}`);

  const rows = (data ?? []) as Array<{ id: string; body: string; user_id: string; created_at: string }>;
  const authorIds = [...new Set(rows.map((r) => r.user_id))];
  const names = new Map<string, string | null>();
  if (authorIds.length > 0) {
    const { data: profiles, error: profErr } = await admin
      .from('profiles')
      .select('id, display_name')
      .in('id', authorIds);
    if (profErr) throw new Error(`Không tải được người bình luận: ${profErr.message}`);
    for (const p of (profiles ?? []) as Array<{ id: string; display_name: string | null }>) {
      names.set(p.id, p.display_name);
    }
  }

  return rows.map((r) => ({
    id: r.id,
    body: r.body,
    authorName: commentAuthorName(names.get(r.user_id)),
    createdAt: r.created_at,
    mine: viewerId !== null && r.user_id === viewerId,
  }));
}

/** Thêm like. Trùng (đã like rồi) thì bỏ qua, không tăng đếm hai lần. */
export async function addLike(videoId: string, userId: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from('public_video_likes')
    .upsert({ video_id: videoId, user_id: userId }, { onConflict: 'video_id,user_id', ignoreDuplicates: true });
  if (error) throw new Error(`Không thích được video: ${error.message}`);
}

export async function removeLike(videoId: string, userId: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from('public_video_likes')
    .delete()
    .eq('video_id', videoId)
    .eq('user_id', userId);
  if (error) throw new Error(`Không bỏ thích được video: ${error.message}`);
}

export async function addComment(videoId: string, userId: string, body: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from('public_video_comments')
    .insert({ video_id: videoId, user_id: userId, body });
  if (error) throw new Error(`Không gửi được bình luận: ${error.message}`);
}

/** Video nào trong danh sách người này đã thích. Không có userId thì trả về tập rỗng. */
async function likedVideoIds(userId: string | null, videoIds: string[]): Promise<Set<string>> {
  if (!userId || videoIds.length === 0) return new Set();
  const { data, error } = await getSupabaseAdmin()
    .from('public_video_likes')
    .select('video_id')
    .eq('user_id', userId)
    .in('video_id', videoIds);
  if (error) throw new Error(`Không tải được lượt thích: ${error.message}`);
  return new Set(((data ?? []) as Array<{ video_id: string }>).map((r) => r.video_id));
}
