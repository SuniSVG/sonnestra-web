'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import { useParams } from 'next/navigation';
import { ArrowLeft, Heart, Link as LinkIcon, Check, Loader2, AlertCircle, Send } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import {
  COMMENT_MAX_LENGTH,
  formatDuration,
  readApiError,
  type PublicVideo,
  type PublicVideoComment,
} from '@/lib/public-videos/contract';

interface DetailResponse {
  video: PublicVideo;
  comments: PublicVideoComment[];
  signedIn: boolean;
}

/** Trang xem một video: ai cũng xem được, thích và bình luận cần đăng nhập, chia sẻ bằng copy link. */
export default function PublicVideoDetailPage() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const { id } = useParams<{ id: string }>();

  const [data, setData] = useState<DetailResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [likeBusy, setLikeBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);

  const loadDetail = useCallback(async () => {
    const res = await fetch(`/api/public-videos/${id}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(await readApiError(res, v('Không tải được video', 'Could not load the video')));
    const json = (await res.json()) as DetailResponse;
    setData(json);
    return json;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, en]);

  useEffect(() => {
    loadDetail().catch((err: unknown) => setLoadError(err instanceof Error ? err.message : 'Lỗi'));
  }, [loadDetail]);

  const loginHref = `/auth/login?next=${encodeURIComponent(`/videos/${id}`)}`;

  async function toggleLike() {
    if (!data || likeBusy) return;
    const { video } = data;
    const nextLiked = !video.liked;
    // Cập nhật ngay cho cảm giác nhanh, lỗi thì trả về số cũ
    setData({
      ...data,
      video: { ...video, liked: nextLiked, likeCount: Math.max(0, video.likeCount + (nextLiked ? 1 : -1)) },
    });
    setLikeBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/public-videos/${id}/like`, { method: nextLiked ? 'POST' : 'DELETE' });
      if (!res.ok) throw new Error(await readApiError(res, v('Không thực hiện được', 'Action failed')));
      const json = (await res.json()) as { likeCount: number | null };
      if (typeof json.likeCount === 'number') {
        setData((cur) => (cur ? { ...cur, video: { ...cur.video, likeCount: json.likeCount as number } } : cur));
      }
    } catch (err) {
      setData((cur) => (cur ? { ...cur, video: { ...cur.video, liked: video.liked, likeCount: video.likeCount } } : cur));
      setActionError(err instanceof Error ? err.message : v('Lỗi', 'Error'));
    } finally {
      setLikeBusy(false);
    }
  }

  async function copyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError(v('Trình duyệt chặn sao chép. Hãy sao chép link trên thanh địa chỉ.', 'Your browser blocked copying. Copy the link from the address bar.'));
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || posting) return;
    setPosting(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/public-videos/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error(await readApiError(res, v('Không gửi được bình luận', 'Could not send the comment')));
      setDraft('');
      await loadDetail();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : v('Lỗi', 'Error'));
    } finally {
      setPosting(false);
    }
  }

  const dateFmt = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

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

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0A0F1A] flex items-center justify-center gap-2 text-[#94A3B8]">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>{v('Đang tải...', 'Loading...')}</span>
      </div>
    );
  }

  const { video, comments, signedIn } = data;
  const duration = formatDuration(video.durationSeconds);

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-[#F8FAFC]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <Link href="/videos" className="inline-flex items-center gap-1.5 text-sm text-[#94A3B8] hover:text-[#F8FAFC] mb-5">
          <ArrowLeft className="w-4 h-4" />
          {v('Video công khai', 'Public videos')}
        </Link>

        <div className="overflow-hidden rounded-2xl border border-[#26324D] bg-black">
          {video.url ? (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video key={video.url} src={video.url} controls playsInline preload="metadata" className="w-full aspect-video bg-black" />
          ) : (
            <div className="aspect-video flex items-center justify-center text-sm text-[#94A3B8]">
              {v('Video chưa sẵn sàng để xem.', 'This video is not ready to play.')}
            </div>
          )}
        </div>

        <h1 className="mt-5 text-[22px] sm:text-[26px] font-bold leading-snug">{video.title}</h1>
        <p className="mt-1 text-xs text-[#94A3B8]">
          {dateFmt.format(new Date(video.createdAt))}
          {duration && ` · ${duration}`}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {signedIn ? (
            <button
              type="button"
              onClick={toggleLike}
              disabled={likeBusy}
              aria-pressed={video.liked}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
                video.liked
                  ? 'border-[#F43F5E]/40 bg-[#F43F5E]/10 text-[#FDA4AF]'
                  : 'border-[#26324D] text-[#CBD5E1] hover:bg-white/[0.05]'
              }`}
            >
              <Heart className={`w-4 h-4 ${video.liked ? 'fill-[#F43F5E] text-[#F43F5E]' : ''}`} />
              {video.liked ? v('Đã thích', 'Liked') : v('Thích', 'Like')} · {video.likeCount}
            </button>
          ) : (
            <Link
              href={loginHref}
              className="inline-flex items-center gap-2 rounded-full border border-[#26324D] px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.05]"
            >
              <Heart className="w-4 h-4" />
              {v('Đăng nhập để thích', 'Sign in to like')} · {video.likeCount}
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
        </div>

        {actionError && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}

        {video.description && (
          <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-[#CBD5E1]">{video.description}</p>
        )}

        <section className="mt-10" aria-labelledby="comments-heading">
          <h2 id="comments-heading" className="text-lg font-semibold">
            {v('Bình luận', 'Comments')} <span className="text-[#94A3B8] font-normal">({video.commentCount})</span>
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
            {comments.length === 0 && (
              <li className="text-sm text-[#64748B]">{v('Chưa có bình luận nào.', 'No comments yet.')}</li>
            )}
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
