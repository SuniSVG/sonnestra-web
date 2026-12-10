import { getSupabaseAdmin } from '../supabase/server';
import { env } from '../env';
import {
  COMMENTS_PAGE_LIMIT,
  RANK_POOL_LIMIT,
  VIDEO_LIST_LIMIT,
  commentAuthorName,
  toPublicVideo,
  type PublicVideo,
  type PublicVideoComment,
  type PublicVideoRow,
  type SortKey,
} from './contract';
import { hasSignals, rankVideos, type RankableVideo, type UserSignals } from './ranking';

const VIDEO_COLUMNS =
  'id, title, description, storage_key, duration_seconds, like_count, comment_count, view_count, created_at, thumbnail_path';

/** Cùng một từ khóa lặp lại trong khoảng này thì không ghi thêm vào lịch sử tìm kiếm. */
const SEARCH_DEDUPE_MS = 2 * 60 * 1000;

const SIGNAL_LIMITS = { likes: 500, comments: 200, views: 300, searches: 50 } as const;

export interface ListResult {
  videos: PublicVideo[];
  nextOffset: number | null;
  signedIn: boolean;
  personalized: boolean;
}

function toRankable(row: PublicVideoRow): RankableVideo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    viewCount: row.view_count ?? 0,
    likeCount: row.like_count,
    commentCount: row.comment_count,
    createdAt: row.created_at,
  };
}

/**
 * Danh sách video đã đăng, đã xếp hạng theo sort hoặc theo từ khóa tìm kiếm.
 * Có userId thì dùng tín hiệu của người đó để cá nhân hóa; không thì dùng thứ hạng thịnh hành.
 */
export async function listPublicVideos(opts: {
  userId: string | null;
  sort: SortKey;
  q: string;
  offset: number;
}): Promise<ListResult> {
  const { data, error } = await getSupabaseAdmin()
    .from('public_videos')
    .select(VIDEO_COLUMNS)
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(RANK_POOL_LIMIT);
  if (error) throw new Error(`Không tải được danh sách video: ${error.message}`);

  const rows = (data ?? []) as PublicVideoRow[];
  const signals = opts.userId ? await loadUserSignals(opts.userId) : null;
  const personal = hasSignals(signals);

  const ranked = rankVideos({
    videos: rows.map(toRankable),
    sort: opts.sort,
    query: opts.q,
    signals: personal ? signals : null,
    userId: opts.userId,
    now: Date.now(),
  });

  const page = ranked.slice(opts.offset, opts.offset + VIDEO_LIST_LIMIT);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const likedIds = await likedVideoIds(opts.userId, page.map((v) => v.id));
  const videos = page
    .map((v) => byId.get(v.id))
    .filter((r): r is PublicVideoRow => !!r)
    .map((r) => toPublicVideo(r, likedIds.has(r.id), env.MEDIA_BASE_URL, env.NEXT_PUBLIC_SUPABASE_URL));

  const next = opts.offset + VIDEO_LIST_LIMIT;
  return {
    videos,
    nextOffset: next < ranked.length ? next : null,
    signedIn: !!opts.userId,
    personalized: personal && (opts.sort === 'for-you' || opts.q.length > 0),
  };
}

/**
 * Tín hiệu của một người. Lỗi khi đọc tín hiệu không làm hỏng cả trang:
 * khi đó trả về null và danh sách dùng thứ hạng thịnh hành.
 */
async function loadUserSignals(userId: string): Promise<UserSignals | null> {
  try {
    const admin = getSupabaseAdmin();
    const [likes, comments, views, searches] = await Promise.all([
      admin
        .from('public_video_likes')
        .select('video_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(SIGNAL_LIMITS.likes),
      admin
        .from('public_video_comments')
        .select('video_id')
        .eq('user_id', userId)
        .eq('hidden', false)
        .limit(SIGNAL_LIMITS.comments),
      admin
        .from('public_video_views')
        .select('video_id, progress, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(SIGNAL_LIMITS.views),
      admin
        .from('public_video_searches')
        .select('query, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(SIGNAL_LIMITS.searches),
    ]);
    for (const r of [likes, comments, views, searches]) {
      if (r.error) throw new Error(r.error.message);
    }
    return {
      likedVideoIds: ((likes.data ?? []) as Array<{ video_id: string }>).map((r) => r.video_id),
      commentedVideoIds: ((comments.data ?? []) as Array<{ video_id: string }>).map((r) => r.video_id),
      views: ((views.data ?? []) as Array<{ video_id: string; progress: number; created_at: string }>).map((r) => ({
        videoId: r.video_id,
        progress: Number(r.progress) || 0,
        createdAt: r.created_at,
      })),
      searches: ((searches.data ?? []) as Array<{ query: string; created_at: string }>).map((r) => ({
        query: r.query,
        createdAt: r.created_at,
      })),
    };
  } catch (err: unknown) {
    console.error('[public-videos] không đọc được tín hiệu người dùng:', err instanceof Error ? err.message : err);
    return null;
  }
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
  return toPublicVideo(data as PublicVideoRow, likedIds.has(id), env.MEDIA_BASE_URL, env.NEXT_PUBLIC_SUPABASE_URL);
}

/** Video còn hiển thị (đã đăng). Dùng trước khi ghi like, bình luận hoặc lượt xem. */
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

/**
 * Ghi nhận xem, có khử trùng lặp 3 giờ (xem hàm record_public_video_view, migration 031).
 * Người đã đăng nhập: khóa theo userId. Khách: khóa theo visitorKey (HMAC IP + trình duyệt).
 * Trả về counted = true khi đây là lượt được tính. Lượt lặp chỉ nâng tiến độ xem.
 */
export async function recordView(
  videoId: string,
  identity: { userId: string | null; visitorKey: string | null },
  progress: number
): Promise<{ counted: boolean }> {
  const { data, error } = await getSupabaseAdmin().rpc('record_public_video_view', {
    p_video_id: videoId,
    p_user_id: identity.userId,
    p_visitor_key: identity.userId ? null : identity.visitorKey,
    p_progress: progress,
  });
  if (error) throw new Error(`Không ghi được lượt xem: ${error.message}`);
  return { counted: data === true };
}

/** Ghi từ khóa tìm kiếm của người đã đăng nhập, bỏ qua nếu vừa ghi cùng từ khóa. */
export async function logSearch(userId: string, query: string): Promise<void> {
  const admin = getSupabaseAdmin();
  const since = new Date(Date.now() - SEARCH_DEDUPE_MS).toISOString();
  const { data, error: readErr } = await admin
    .from('public_video_searches')
    .select('id')
    .eq('user_id', userId)
    .eq('query', query)
    .gte('created_at', since)
    .limit(1)
    .maybeSingle();
  if (readErr) throw new Error(`Không đọc được lịch sử tìm kiếm: ${readErr.message}`);
  if (data) return;

  const { error } = await admin.from('public_video_searches').insert({ user_id: userId, query });
  if (error) throw new Error(`Không ghi được lịch sử tìm kiếm: ${error.message}`);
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

/** Số video tối đa trong video sitemap. Google nhận tối đa 50.000 URL mỗi file; mỗi video có 2 URL (vi, en). */
const SITEMAP_VIDEO_LIMIT = 20000;

/** Mọi video đã đăng, mới nhất trước, cho video sitemap. Không cá nhân hóa, không đọc lượt thích. */
export async function listSitemapVideos(): Promise<PublicVideo[]> {
  const { data, error } = await getSupabaseAdmin()
    .from('public_videos')
    .select(VIDEO_COLUMNS)
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(SITEMAP_VIDEO_LIMIT);
  if (error) throw new Error(`Không tải được video cho sitemap: ${error.message}`);
  return ((data ?? []) as PublicVideoRow[]).map((r) =>
    toPublicVideo(r, false, env.MEDIA_BASE_URL, env.NEXT_PUBLIC_SUPABASE_URL)
  );
}

/**
 * Video khác để liên kết nội bộ từ trang chi tiết (giúp Google tìm thấy các trang video).
 * Dùng thứ hạng thịnh hành, không cá nhân hóa, để HTML giống nhau với mọi người và với Googlebot.
 */
export async function relatedPublicVideos(excludeId: string, limit = 12): Promise<PublicVideo[]> {
  const { videos } = await listPublicVideos({ userId: null, sort: 'for-you', q: '', offset: 0 });
  return videos.filter((v) => v.id !== excludeId).slice(0, limit);
}

/** Lưu ảnh bìa (và thời lượng nếu có) cho một video. Chỉ gọi từ API admin. */
export async function setVideoThumbnail(id: string, thumbnailPath: string, durationSeconds: number | null): Promise<void> {
  const patch: Record<string, unknown> = { thumbnail_path: thumbnailPath };
  if (durationSeconds !== null) patch.duration_seconds = durationSeconds;
  const { error } = await getSupabaseAdmin().from('public_videos').update(patch).eq('id', id);
  if (error) throw new Error(`Không lưu được ảnh bìa: ${error.message}`);
}
