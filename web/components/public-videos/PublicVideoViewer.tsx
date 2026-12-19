'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, ChevronLeft, ChevronRight, Heart, Link as LinkIcon, Check, Loader2, AlertCircle, Send, Eye, Volume2, VolumeX, Film, Code2,
} from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import {
  COMMENT_MAX_LENGTH,
  SEARCH_MAX_LENGTH,
  SORT_KEYS,
  formatCount,
  formatDuration,
  parseVideoSegment,
  readApiError,
  videoSegment,
  type PublicVideo,
  type PublicVideoComment,
  type SortKey,
} from '@/lib/public-videos/contract';
import { pick } from '@/lib/i18n/pick';

/**
 * Trình xem video kiểu TikTok, vuốt ngang:
 *  - Vuốt sang PHẢI (hoặc mũi tên phải) để sang video kế tiếp trong danh sách, video mới hơn trong thứ tự hiển thị.
 *  - Vuốt sang TRÁI (hoặc mũi tên trái) để quay lại video trước đó.
 *  - Video mở ra là phát ngay. Nếu trình duyệt chặn phát có tiếng, tự chuyển sang phát tắt tiếng và hiện nút bật tiếng.
 *  - Tải trước: video đang xem, 1 video phía trước và 3 video phía sau.
 * Danh sách lấy đúng sắp xếp và từ khóa mà người dùng đang xem ở trang /videos (đọc từ ?sort= và ?q=).
 */

/** Số video tải trước phía sau và phía trước video đang xem. */
const PRELOAD_AHEAD = 3;
const PRELOAD_BEHIND = 1;
/** Vuốt tối thiểu để chuyển video: quá 18% chiều rộng, hoặc vuốt nhanh và đủ 40px. */
const SWIPE_RATIO = 0.18;
const SWIPE_MIN_PX = 40;
const FLICK_PX_PER_MS = 0.5;
/** Vùng điều khiển của trình phát ở đáy video. Kéo ở đây là tua, không phải vuốt. */
const NATIVE_CONTROLS_PX = 48;

interface Detail {
  video: PublicVideo;
  comments: PublicVideoComment[];
  signedIn: boolean;
}

interface ListPage {
  videos: PublicVideo[];
  nextOffset: number | null;
}

async function fetchJson<T>(url: string, signal: AbortSignal | undefined, fallback: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', signal });
  if (!res.ok) throw new Error(await readApiError(res, fallback));
  return (await res.json()) as T;
}

/**
 * initial: video đang mở, do server đọc sẵn. Khi còn đang tải danh sách, trang vẫn hiện tiêu đề, ảnh bìa
 * và mô tả ngay trong HTML đầu tiên, để Google đọc được nội dung mà không phải chờ JavaScript.
 */
export default function PublicVideoViewer({ initial }: { initial?: PublicVideo | null }) {
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const { id: routeSegment } = useParams<{ id: string }>();
  // Đường dẫn có dạng "<slug>-<uuid>" (hoặc "<uuid>" với link cũ): API chỉ nhận UUID
  const routeId = parseVideoSegment(routeSegment ?? '') ?? routeSegment;

  const [feed, setFeed] = useState<PublicVideo[]>([]);
  const [index, setIndex] = useState(0);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [listCtx, setListCtx] = useState<{ sort: SortKey; q: string }>({ sort: 'for-you', q: '' });
  const [details, setDetails] = useState<Record<string, Detail>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [soundHint, setSoundHint] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; t: number; dx: number; axis: 'x' | 'y' | null; pid: number } | null>(null);
  const loadingMoreRef = useRef(false);
  const fetchedDetailRef = useRef(new Set<string>());
  const reportedRef = useRef(new Map<string, number>());

  // Tải video đang mở và danh sách cùng lúc
  useEffect(() => {
    const ctrl = new AbortController();
    const sp = new URLSearchParams(window.location.search);
    const sortRaw = sp.get('sort') ?? '';
    const sort: SortKey = (SORT_KEYS as readonly string[]).includes(sortRaw) ? (sortRaw as SortKey) : 'for-you';
    const q = (sp.get('q') ?? '').trim().slice(0, SEARCH_MAX_LENGTH);
    setListCtx({ sort, q });
    setLoading(true);
    setLoadError(null);

    const listParams = new URLSearchParams({ sort, offset: '0' });
    if (q) listParams.set('q', q);

    Promise.all([
      fetchJson<Detail>(`/api/public-videos/${routeId}`, ctrl.signal, v('Không tải được video', 'Could not load the video')),
      fetchJson<ListPage>(`/api/public-videos?${listParams.toString()}`, ctrl.signal, v('Không tải được danh sách', 'Could not load the list')),
    ])
      .then(([detail, list]) => {
        const pos = list.videos.findIndex((x) => x.id === detail.video.id);
        if (pos >= 0) {
          setFeed(list.videos);
          setIndex(pos);
        } else {
          // Video không nằm trong trang đầu (ví dụ đã bị lọc): đặt lên đầu danh sách
          setFeed([detail.video, ...list.videos]);
          setIndex(0);
        }
        setNextOffset(list.nextOffset);
        setDetails({ [detail.video.id]: detail });
        fetchedDetailRef.current.add(detail.video.id);
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setLoadError(err instanceof Error ? err.message : v('Lỗi không xác định', 'Unknown error'));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, en]);

  const active = feed[index];
  const activeId = active?.id;

  // Giữ đường dẫn đúng với video đang xem, để chia sẻ hoặc tải lại vẫn ra đúng video
  useEffect(() => {
    if (!activeId) return;
    const current = window.location.pathname + window.location.search;
    const next =
      window.location.pathname.replace(/\/videos\/[^/]+\/?$/, `/videos/${videoSegment(active)}`) + window.location.search;
    if (next !== current) window.history.replaceState(window.history.state, '', next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  // Bình luận và trạng thái đăng nhập của video đang xem: tải một lần rồi nhớ lại
  useEffect(() => {
    if (!activeId || fetchedDetailRef.current.has(activeId)) return;
    fetchedDetailRef.current.add(activeId);
    fetchJson<Detail>(`/api/public-videos/${activeId}`, undefined, v('Không tải được bình luận', 'Could not load comments'))
      .then((d) => setDetails((cur) => ({ ...cur, [activeId]: d })))
      .catch(() => fetchedDetailRef.current.delete(activeId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  const loadMore = useCallback(async () => {
    if (nextOffset === null || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    try {
      const p = new URLSearchParams({ sort: listCtx.sort, offset: String(nextOffset) });
      if (listCtx.q) p.set('q', listCtx.q);
      const page = await fetchJson<ListPage>(`/api/public-videos?${p.toString()}`, undefined, v('Không tải thêm được', 'Could not load more'));
      setFeed((cur) => {
        const seen = new Set(cur.map((x) => x.id));
        return [...cur, ...page.videos.filter((x) => !seen.has(x.id))];
      });
      setNextOffset(page.nextOffset);
    } catch {
      // Lỗi tải thêm không chặn việc xem; lần vuốt sau sẽ thử lại
    } finally {
      loadingMoreRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextOffset, listCtx]);

  // Sắp hết danh sách đã tải thì lấy thêm trang sau
  useEffect(() => {
    if (nextOffset === null) return;
    if (feed.length - index > PRELOAD_AHEAD + 2) return;
    loadMore();
  }, [index, feed.length, nextOffset, loadMore]);

  const navigate = useCallback(
    (dir: 1 | -1) => {
      const target = index + dir;
      setDragging(false);
      setDragX(0);
      if (target < 0 || target >= feed.length) return;
      setIndex(target);
    },
    [index, feed.length]
  );

  // Phím mũi tên trái/phải
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigate(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigate(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  // Vuốt bằng chuột hoặc cảm ứng
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const t = e.target as HTMLElement;
    if (t.closest('button, a, input, textarea, select')) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (t.tagName === 'VIDEO' && e.clientY > rect.bottom - NATIVE_CONTROLS_PX) return;
    dragRef.current = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, axis: null, pid: e.pointerId };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (d.axis === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (d.axis === 'y') {
        dragRef.current = null;
        return;
      }
      stageRef.current?.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    d.dx = dx;
    // Ở đầu hoặc cuối danh sách thì kéo nặng hơn (hiệu ứng nẩy lại)
    const blocked = (dx > 0 && index + 1 >= feed.length) || (dx < 0 && index === 0);
    setDragX(blocked ? dx * 0.3 : dx);
  }

  function onPointerEnd() {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.axis !== 'x') return;
    const w = stageRef.current?.clientWidth ?? 1;
    const elapsed = Math.max(1, performance.now() - d.t);
    const flick = Math.abs(d.dx) >= SWIPE_MIN_PX && Math.abs(d.dx) / elapsed >= FLICK_PX_PER_MS;
    const far = Math.abs(d.dx) >= w * SWIPE_RATIO;
    if (flick || far) navigate(d.dx > 0 ? 1 : -1);
    else {
      setDragging(false);
      setDragX(0);
    }
  }

  // Ghi lượt xem theo video. Tiến độ chỉ tăng, lượt lặp không gửi lại.
  const reportView = useCallback((videoId: string, fraction: number) => {
    const p = Math.min(1, Math.max(0, fraction));
    const prev = reportedRef.current.get(videoId) ?? -1;
    if (prev >= 1 || p <= prev) return;
    reportedRef.current.set(videoId, p);
    fetch(`/api/public-videos/${videoId}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress: p }),
      keepalive: true,
    }).catch(() => {});
  }, []);

  const onBlocked = useCallback(() => {
    setMuted(true);
    setSoundHint(true);
  }, []);

  function patchVideo(videoId: string, patch: Partial<PublicVideo>) {
    setFeed((cur) => cur.map((x) => (x.id === videoId ? { ...x, ...patch } : x)));
    setDetails((cur) =>
      cur[videoId] ? { ...cur, [videoId]: { ...cur[videoId], video: { ...cur[videoId].video, ...patch } } } : cur
    );
  }

  async function toggleLike() {
    if (!active || likeBusy) return;
    const vid = active.id;
    const was = active.liked;
    const now = !was;
    const before = active.likeCount;
    patchVideo(vid, { liked: now, likeCount: Math.max(0, before + (now ? 1 : -1)) });
    setLikeBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/public-videos/${vid}/like`, { method: now ? 'POST' : 'DELETE' });
      if (!res.ok) throw new Error(await readApiError(res, v('Không thực hiện được', 'Action failed')));
      const json = (await res.json()) as { likeCount: number | null };
      if (typeof json.likeCount === 'number') patchVideo(vid, { likeCount: json.likeCount });
    } catch (err) {
      patchVideo(vid, { liked: was, likeCount: before });
      setActionError(err instanceof Error ? err.message : v('Lỗi', 'Error'));
    } finally {
      setLikeBusy(false);
    }
  }

  async function copyLink() {
    try {
      // Link sạch, không kèm ?sort=&q=, để mọi lượt chia sẻ dồn về cùng một đường dẫn chuẩn
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError(v('Trình duyệt chặn sao chép. Hãy sao chép link trên thanh địa chỉ.', 'Your browser blocked copying. Copy the link from the address bar.'));
    }
  }

  /** Mã iframe để site khác nhúng video (mỗi lần nhúng là một liên kết trỏ về trang video). */
  async function copyEmbed() {
    if (!active) return;
    const src = `${window.location.origin}/embed/video/${active.id}`;
    const title = active.title.replace(/"/g, '&quot;');
    const code = `<iframe src="${src}" title="${title}" width="560" height="315" style="border:0;max-width:100%" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
    try {
      await navigator.clipboard.writeText(code);
      setEmbedCopied(true);
      window.setTimeout(() => setEmbedCopied(false), 2000);
    } catch {
      setActionError(v('Trình duyệt chặn sao chép mã nhúng.', 'Your browser blocked copying the embed code.'));
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || posting || !activeId) return;
    setPosting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/public-videos/${activeId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error(await readApiError(res, v('Không gửi được bình luận', 'Could not send the comment')));
      setDraft('');
      const fresh = await fetchJson<Detail>(`/api/public-videos/${activeId}`, undefined, v('Không tải được bình luận', 'Could not load comments'));
      setDetails((cur) => ({ ...cur, [activeId]: fresh }));
      patchVideo(activeId, { commentCount: fresh.video.commentCount });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : v('Lỗi', 'Error'));
    } finally {
      setPosting(false);
    }
  }

  const dateFmt = new Intl.DateTimeFormat(pick(locale, { en: 'en-US', vi: 'vi-VN' }), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  const loginHref = `/auth/login?next=${encodeURIComponent(`/videos/${active ? videoSegment(active) : routeSegment}`)}`;

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC] px-4 py-10">
        <div role="alert" className="max-w-3xl mx-auto flex items-start gap-3 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{loadError}</span>
        </div>
        <div className="max-w-3xl mx-auto mt-6">
          <Link href="/videos" className="text-sm text-[#94A3B8] hover:text-[#F8FAFC]">← {v('Về danh sách video', 'Back to videos')}</Link>
        </div>
      </div>
    );
  }

  if ((loading || !active) && initial && initial.id === routeId) {
    const initialDuration = formatDuration(initial.durationSeconds);
    return (
      <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <Link href="/videos" className="inline-flex items-center gap-1.5 text-sm text-[#94A3B8] hover:text-[#F8FAFC] mb-5">
            <ArrowLeft className="w-4 h-4" />
            {v('Video công khai', 'Public videos')}
          </Link>
          <div className="relative mx-auto w-full aspect-video max-h-[70vh] overflow-hidden rounded-2xl border border-[#26324D] bg-black">
            {initial.thumbnailUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={initial.thumbnailUrl} alt={initial.title} className="absolute inset-0 h-full w-full object-contain" />
            )}
            <span className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white/80">
              <Loader2 className="w-5 h-5 animate-spin" />
              {v('Đang tải video...', 'Loading video...')}
            </span>
          </div>
          <h1 className="mt-10 text-[22px] sm:text-[26px] font-bold leading-snug">{initial.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
            {initialDuration && <span>{initialDuration}</span>}
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {v(`${initial.viewCount.toLocaleString('vi-VN')} lượt xem`, `${initial.viewCount.toLocaleString('en-US')} views`)}
            </span>
          </p>
          {initial.description && (
            <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-[#CBD5E1]">{initial.description}</p>
          )}
        </div>
      </div>
    );
  }

  if (loading || !active) {
    return (
      <div className="min-h-screen bg-[#0A0F1A] flex items-center justify-center gap-2 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>{v('Đang tải...', 'Loading...')}</span>
      </div>
    );
  }

  const detail = details[active.id];
  const signedIn = detail?.signedIn ?? false;
  const comments = detail?.comments ?? [];
  const duration = formatDuration(active.durationSeconds);
  const windowStart = Math.max(0, index - PRELOAD_BEHIND);
  const windowEnd = Math.min(feed.length - 1, index + PRELOAD_AHEAD);
  const canNext = index + 1 < feed.length;
  const canPrev = index > 0;

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <Link href="/videos" className="inline-flex items-center gap-1.5 text-sm text-[#94A3B8] hover:text-[#F8FAFC] mb-5">
          <ArrowLeft className="w-4 h-4" />
          {v('Video công khai', 'Public videos')}
        </Link>

        <div
          ref={stageRef}
          className="relative mx-auto w-full aspect-video max-h-[70vh] overflow-hidden rounded-2xl border border-[#26324D] bg-black select-none"
          style={{ touchAction: 'pan-y' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `translateX(calc(${index * 100}% + ${dragX}px))`,
              transition: dragging ? 'none' : 'transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1)',
            }}
          >
            {feed.slice(windowStart, windowEnd + 1).map((item, j) => {
              const k = windowStart + j;
              return (
                <Slide
                  key={item.id}
                  video={item}
                  left={-k * 100}
                  active={k === index}
                  muted={muted}
                  onBlocked={onBlocked}
                  onReport={(f) => reportView(item.id, f)}
                  unavailableText={v('Video chưa sẵn sàng để xem.', 'This video is not ready to play.')}
                />
              );
            })}
          </div>

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
            <span className="rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">
              {index + 1} / {feed.length}
              {nextOffset !== null ? '+' : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                setMuted((m) => !m);
                setSoundHint(false);
              }}
              aria-label={muted ? v('Bật tiếng', 'Unmute') : v('Tắt tiếng', 'Mute')}
              className="pointer-events-auto rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {soundHint && muted && (
            <button
              type="button"
              onClick={() => {
                setMuted(false);
                setSoundHint(false);
              }}
              className="absolute left-1/2 top-14 -translate-x-1/2 rounded-full bg-white/90 px-4 py-1.5 text-sm font-medium text-black shadow"
            >
              {v('Chạm để bật tiếng', 'Tap to unmute')}
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={!canPrev}
            aria-label={v('Video trước', 'Previous video')}
            className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 disabled:opacity-30 sm:flex"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            disabled={!canNext}
            aria-label={v('Video tiếp theo', 'Next video')}
            className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 disabled:opacity-30 sm:flex"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        <p className="mt-2 text-center text-xs text-[#64748B]">
          {v('Vuốt sang phải để xem video tiếp theo, sang trái để xem video trước đó.', 'Swipe right for the next video, left for the previous one.')}
        </p>

        <h1 className="mt-4 text-[22px] sm:text-[26px] font-bold leading-snug">{active.title}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#94A3B8]">
          <span>{dateFmt.format(new Date(active.createdAt))}</span>
          {duration && <span>· {duration}</span>}
          <span className="inline-flex items-center gap-1" aria-label={v('Lượt xem', 'Views')}>
            <Eye className="w-3.5 h-3.5" />
            {v(`${active.viewCount.toLocaleString('vi-VN')} lượt xem`, `${active.viewCount.toLocaleString('en-US')} views`)}
          </span>
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {signedIn ? (
            <button
              type="button"
              onClick={toggleLike}
              disabled={likeBusy}
              aria-pressed={active.liked}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
                active.liked ? 'border-[#F43F5E]/40 bg-[#F43F5E]/10 text-[#FDA4AF]' : 'border-[#26324D] text-[#CBD5E1] hover:bg-white/[0.05]'
              }`}
            >
              <Heart className={`w-4 h-4 ${active.liked ? 'fill-[#F43F5E] text-[#F43F5E]' : ''}`} />
              {active.liked ? v('Đã thích', 'Liked') : v('Thích', 'Like')} · {formatCount(active.likeCount, locale)}
            </button>
          ) : (
            <Link href={loginHref} className="inline-flex items-center gap-2 rounded-full border border-[#26324D] px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.05]">
              <Heart className="w-4 h-4" />
              {v('Đăng nhập để thích', 'Sign in to like')} · {formatCount(active.likeCount, locale)}
            </Link>
          )}
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-2 rounded-full border border-[#26324D] px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.05]"
          >
            {copied ? <Check className="w-4 h-4 text-[#34D399]" /> : <LinkIcon className="w-4 h-4" />}
            {copied ? v('Đã sao chép link', 'Link copied') : v('Chia sẻ (sao chép link)', 'Share (copy link)')}
          </button>
          {active.url && (
            <button
              type="button"
              onClick={copyEmbed}
              className="inline-flex items-center gap-2 rounded-full border border-[#26324D] px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.05]"
            >
              {embedCopied ? <Check className="w-4 h-4 text-[#34D399]" /> : <Code2 className="w-4 h-4" />}
              {embedCopied ? v('Đã sao chép mã nhúng', 'Embed code copied') : v('Nhúng vào web', 'Embed')}
            </button>
          )}
        </div>

        {actionError && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}

        {active.description && <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-[#CBD5E1]">{active.description}</p>}

        <section className="mt-10" aria-labelledby="comments-heading">
          <h2 id="comments-heading" className="text-lg font-semibold">
            {v('Bình luận', 'Comments')} <span className="text-[#94A3B8] font-normal">({formatCount(active.commentCount, locale)})</span>
          </h2>

          {signedIn ? (
            <form onSubmit={submitComment} className="mt-4 flex gap-2">
              <label htmlFor="comment-input" className="sr-only">{v('Viết bình luận', 'Write a comment')}</label>
              <input
                id="comment-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={COMMENT_MAX_LENGTH}
                placeholder={v('Viết bình luận...', 'Write a comment...')}
                className="flex-1 rounded-xl border border-[#26324D] bg-[#121B2E] px-4 py-2.5 text-sm placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#34D399]/40"
              />
              <button
                type="submit"
                disabled={posting || draft.trim().length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-[#34D399] px-4 py-2.5 text-sm font-semibold text-[#0A0F1A] disabled:opacity-50"
              >
                {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {v('Gửi', 'Send')}
              </button>
            </form>
          ) : (
            <p className="mt-4 text-sm text-[#94A3B8]">
              <Link href={loginHref} className="text-[#34D399] hover:underline">{v('Đăng nhập', 'Sign in')}</Link>
              {v(' để bình luận.', ' to comment.')}
            </p>
          )}

          <ul className="mt-6 space-y-4">
            {!detail && (
              <li className="flex items-center gap-2 text-sm text-[#64748B]">
                <Loader2 className="w-4 h-4 animate-spin" /> {v('Đang tải bình luận...', 'Loading comments...')}
              </li>
            )}
            {detail && comments.length === 0 && <li className="text-sm text-[#64748B]">{v('Chưa có bình luận nào.', 'No comments yet.')}</li>}
            {comments.map((c) => (
              <li key={c.id} className="rounded-xl border border-[#1E293B] bg-[#0F1729] p-4">
                <div className="flex items-center justify-between gap-3 text-xs text-[#94A3B8]">
                  <span className="font-semibold text-[#E2E8F0]">
                    {c.authorName}
                    {c.mine && <span className="ml-2 text-[#34D399]">({v('bạn', 'you')})</span>}
                  </span>
                  <time dateTime={c.createdAt}>{dateFmt.format(new Date(c.createdAt))}</time>
                </div>
                {/* Nội dung hiển thị như văn bản thuần, không render HTML */}
                <p className="mt-2 whitespace-pre-wrap text-sm text-[#CBD5E1] break-words">{c.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Một video trong dải vuốt. Chỉ video đang mở được phát. Các video khác được tải trước ở chế độ auto. */
function Slide({
  video,
  left,
  active,
  muted,
  onBlocked,
  onReport,
  unavailableText,
}: {
  video: PublicVideo;
  left: number;
  active: boolean;
  muted: boolean;
  onBlocked: () => void;
  onReport: (fraction: number) => void;
  unavailableText: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const wasActive = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = muted;
    if (!active) {
      wasActive.current = false;
      el.pause();
      return;
    }
    // Mở lại video thì bắt đầu từ đầu, giống các ứng dụng video ngắn
    if (!wasActive.current) {
      try {
        el.currentTime = 0;
      } catch {
        // Video chưa đủ dữ liệu để tua: không sao, phát từ vị trí hiện tại
      }
      wasActive.current = true;
    }
    el.play().catch(() => {
      // Trình duyệt chặn phát có tiếng: chuyển sang tắt tiếng và phát lại
      if (!el.muted) {
        el.muted = true;
        onBlocked();
        el.play().catch(() => {});
      }
    });
  }, [active, muted, onBlocked]);

  const fraction = () => {
    const el = ref.current;
    return el && Number.isFinite(el.duration) && el.duration > 0 ? el.currentTime / el.duration : 0;
  };

  return (
    <div className="absolute top-0 bottom-0 w-full flex items-center justify-center bg-black" style={{ left: `${left}%` }}>
      {video.url ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video
          ref={ref}
          src={video.url}
          poster={video.thumbnailUrl ?? undefined}
          loop
          playsInline
          controls
          preload="auto"
          onPlay={() => onReport(0)}
          onPause={() => onReport(fraction())}
          onTimeUpdate={() => {
            if (fraction() >= 0.95) onReport(1);
          }}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-sm text-[#94A3B8]">
          <Film className="w-8 h-8 text-[#475569]" />
          {unavailableText}
        </div>
      )}
    </div>
  );
}
