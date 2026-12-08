import type { SortKey } from './contract';

/**
 * Xếp hạng và tìm kiếm cho tab Video công khai. Không có mô hình học máy:
 * toàn bộ chạy trên máy chủ, dựa trên tín hiệu người dùng đã tạo ra
 * (lượt xem và mức xem hết, lượt thích, bình luận, từ khóa đã tìm) và nội dung video.
 *
 * Ý tưởng:
 *  - Hồ sơ sở thích (interest profile): một vector từ khóa có trọng số, cập nhật theo
 *    tín hiệu. Thích và bình luận nặng hơn xem. Xem hết nặng hơn xem dở. Tín hiệu cũ
 *    mất dần (suy giảm theo thời gian, chu kỳ bán rã 14 ngày; tìm kiếm 7 ngày).
 *  - Dành cho bạn = độ liên quan với hồ sơ + độ phổ biến + tương tác + độ mới,
 *    trừ phần đã xem (xem càng hết thì trừ càng nhiều), cộng nhiễu nhỏ cố định theo ngày
 *    để feed đổi nhẹ mỗi ngày nhưng không nhảy lung tung khi tải lại.
 *  - Khách chưa đăng nhập hoặc người mới (chưa có tín hiệu): dùng công thức thịnh hành.
 *  - Tìm kiếm: khớp theo tiêu đề (mạnh hơn), mô tả; không phân biệt dấu tiếng Việt
 *    (gõ "dong ho" vẫn ra "Đồng hồ"); khớp đủ ít nhất một nửa các từ khóa; rồi cộng điểm
 *    liên quan cá nhân, phổ biến và độ mới.
 *
 * Module này thuần (không gọi DB), nên kiểm thử được trực tiếp.
 */

const DAY_MS = 86_400_000;
const PROFILE_HALF_LIFE_DAYS = 14;
const SEARCH_HALF_LIFE_DAYS = 7;
const FRESH_HALF_LIFE_DAYS = 10;
const EXPLORE_NOISE = 0.1;

/** Từ rỗng tiếng Việt và tiếng Anh thường gặp. Bỏ để không làm loãng so khớp. */
const STOPWORDS = new Set([
  'va', 'la', 'cua', 'cho', 'cac', 'mot', 'nhung', 'co', 'khong', 'nay', 'do', 'trong', 'voi', 'den', 'di', 'da',
  'se', 'duoc', 've', 'tu', 'the', 'and', 'for', 'the', 'of', 'in', 'is', 'an', 'to', 'on', 'at', 'it',
]);

export interface RankableVideo {
  id: string;
  title: string;
  description: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  createdAt: string;
}

export interface UserSignals {
  likedVideoIds: string[];
  commentedVideoIds: string[];
  views: Array<{ videoId: string; progress: number; createdAt: string }>;
  searches: Array<{ query: string; createdAt: string }>;
}

export interface RankInput {
  videos: RankableVideo[];
  sort: SortKey;
  query: string;
  signals: UserSignals | null;
  userId: string | null;
  now: number;
}

type TermVector = Map<string, number>;

/** Bỏ dấu, đổi đ thành d, chữ thường. "Đồng hồ Phiên Tòa" -> "dong ho phien toa". */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Tách từ: chữ và số (kể cả chữ không phải Latinh), bỏ từ quá ngắn và từ rỗng. */
export function tokenize(s: string): string[] {
  return normalizeText(s)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

/** Vector từ khóa của một video: từ trong tiêu đề nặng gấp đôi từ trong mô tả. */
function termVector(title: string, description: string): TermVector {
  const vec: TermVector = new Map();
  for (const t of new Set(tokenize(title))) vec.set(t, (vec.get(t) ?? 0) + 2);
  for (const t of new Set(tokenize(description))) vec.set(t, (vec.get(t) ?? 0) + 1);
  return vec;
}

function addScaled(target: TermVector, src: TermVector, scale: number): void {
  for (const [k, w] of src) target.set(k, (target.get(k) ?? 0) + w * scale);
}

function norm(v: TermVector): number {
  let s = 0;
  for (const w of v.values()) s += w * w;
  return Math.sqrt(s);
}

/** Độ tương đồng cosine giữa hai vector, từ 0 đến 1. */
function cosine(a: TermVector, b: TermVector): number {
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [k, w] of small) {
    const o = big.get(k);
    if (o !== undefined) dot += w * o;
  }
  const denom = norm(a) * norm(b);
  return denom > 0 ? dot / denom : 0;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));

function ageMs(iso: string, now: number): number {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, now - t) : 0;
}

/** Tín hiệu suy giảm theo thời gian: sau một chu kỳ bán rã còn một nửa. */
function decay(iso: string, now: number, halfLifeDays: number): number {
  return Math.pow(0.5, ageMs(iso, now) / (halfLifeDays * DAY_MS));
}

/** Phổ biến: log theo lượt xem, chạm mức 1 ở khoảng 10.000 lượt. */
function popularity(viewCount: number): number {
  return Math.min(1, Math.log10(1 + Math.max(0, viewCount)) / 4);
}

/** Tương tác trên mỗi lượt xem (thích và bình luận). Có làm mượt để video mới ít lượt không bị đẩy quá cao. */
function engagement(v: RankableVideo): number {
  const raw = (v.likeCount * 2 + v.commentCount * 3) / (v.viewCount + 5);
  return Math.min(1, raw * 3);
}

/** Độ mới: video đăng hôm nay ~1, 10 ngày trước ~0.5. */
function freshness(createdAt: string, now: number): number {
  return decay(createdAt, now, FRESH_HALF_LIFE_DAYS);
}

/** Nhiễu cố định theo (người dùng, ngày, video): cùng một ngày thì thứ tự không đổi. */
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** Hồ sơ sở thích: thích x3, bình luận x2, xem theo (0.5 + tiến độ) và suy giảm, tìm kiếm x2 và suy giảm nhanh. */
export function buildInterestProfile(signals: UserSignals, terms: Map<string, TermVector>, now: number): TermVector {
  const profile: TermVector = new Map();

  for (const id of signals.likedVideoIds) {
    const t = terms.get(id);
    if (t) addScaled(profile, t, 3);
  }
  for (const id of signals.commentedVideoIds) {
    const t = terms.get(id);
    if (t) addScaled(profile, t, 2);
  }
  for (const view of signals.views) {
    const t = terms.get(view.videoId);
    if (!t) continue;
    addScaled(profile, t, (0.5 + clamp01(view.progress)) * decay(view.createdAt, now, PROFILE_HALF_LIFE_DAYS));
  }
  for (const s of signals.searches) {
    const w = 2 * decay(s.createdAt, now, SEARCH_HALF_LIFE_DAYS);
    for (const tok of new Set(tokenize(s.query))) profile.set(tok, (profile.get(tok) ?? 0) + w);
  }
  return profile;
}

/** Dành cho bạn (hoặc thịnh hành nếu chưa có tín hiệu). */
function forYou(
  videos: RankableVideo[],
  terms: Map<string, TermVector>,
  profile: TermVector | null,
  signals: UserSignals | null,
  userId: string | null,
  now: number
): RankableVideo[] {
  const seen = new Map<string, number>();
  for (const view of signals?.views ?? []) {
    seen.set(view.videoId, Math.max(seen.get(view.videoId) ?? 0, clamp01(view.progress)));
  }
  const dayIndex = Math.floor(now / DAY_MS);
  const who = userId ?? 'anon';

  const scored = videos.map((v) => {
    const pop = popularity(v.viewCount);
    const eng = engagement(v);
    const fresh = freshness(v.createdAt, now);
    const base = profile
      ? 0.55 * Math.min(1, cosine(profile, terms.get(v.id) ?? new Map()) * 2.5) + 0.15 * pop + 0.15 * eng + 0.15 * fresh
      : 0.4 * pop + 0.3 * eng + 0.3 * fresh;
    const progress = seen.get(v.id);
    const penalty = progress === undefined ? 0 : 0.3 + 0.3 * progress;
    const noise = EXPLORE_NOISE * hash01(`${who}:${dayIndex}:${v.id}`);
    return { v, score: base - penalty + noise };
  });
  return scored.sort((a, b) => b.score - a.score).map((x) => x.v);
}

/** Tìm kiếm: khớp từ khóa (có bỏ dấu), xếp theo độ khớp rồi đến cá nhân hóa, phổ biến, độ mới. */
function search(
  videos: RankableVideo[],
  query: string,
  terms: Map<string, TermVector>,
  profile: TermVector | null,
  now: number
): RankableVideo[] {
  const qNorm = normalizeText(query).trim();
  let qTokens = [...new Set(tokenize(query))];
  if (qTokens.length === 0) qTokens = qNorm.split(/\s+/).filter(Boolean);
  if (qTokens.length === 0) return videos;

  const scored: Array<{ v: RankableVideo; score: number }> = [];
  for (const v of videos) {
    const titleNorm = normalizeText(v.title);
    const descNorm = normalizeText(v.description);
    const titleTokens = tokenize(v.title);
    const descTokens = new Set(tokenize(v.description));

    let text = 0;
    let matched = 0;
    for (const t of qTokens) {
      let best = 0;
      if (titleTokens.includes(t)) best = 3;
      else if (titleTokens.some((x) => x.startsWith(t))) best = 2;
      else if (titleNorm.includes(t)) best = 1.5;
      else if (descTokens.has(t)) best = 1;
      else if (descNorm.includes(t)) best = 0.5;
      if (best > 0) {
        matched++;
        text += best;
      }
    }
    if (matched === 0) continue;
    const coverage = matched / qTokens.length;
    if (qTokens.length > 1 && coverage < 0.5) continue;
    if (qNorm.length >= 3 && titleNorm.includes(qNorm)) text += 4;

    const relevance = profile ? Math.min(1, cosine(profile, terms.get(v.id) ?? new Map()) * 2.5) : 0;
    const score =
      text * (0.5 + 0.5 * coverage) + 1.5 * relevance + 0.5 * popularity(v.viewCount) + 0.3 * freshness(v.createdAt, now);
    scored.push({ v, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.v);
}

/**
 * Điểm vào duy nhất cho danh sách video.
 * Có query thì tìm kiếm; không có thì sắp xếp theo sort.
 */
export function rankVideos(input: RankInput): RankableVideo[] {
  const { videos, sort, signals, userId, now } = input;
  const terms = new Map<string, TermVector>();
  for (const v of videos) terms.set(v.id, termVector(v.title, v.description));

  const profileRaw = signals ? buildInterestProfile(signals, terms, now) : null;
  const profile = profileRaw && norm(profileRaw) > 0 ? profileRaw : null;

  const q = input.query.trim();
  if (q) return search(videos, q, terms, profile, now);

  const byRecency = (a: RankableVideo, b: RankableVideo) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
  switch (sort) {
    case 'new':
      return [...videos].sort(byRecency);
    case 'views':
      return [...videos].sort((a, b) => b.viewCount - a.viewCount || byRecency(a, b));
    case 'likes':
      return [...videos].sort((a, b) => b.likeCount - a.likeCount || byRecency(a, b));
    case 'for-you':
    default:
      return forYou(videos, terms, profile, signals, userId, now);
  }
}

/** Có tín hiệu nào để cá nhân hóa không. Dùng để báo cho giao diện biết. */
export function hasSignals(signals: UserSignals | null): boolean {
  if (!signals) return false;
  return (
    signals.likedVideoIds.length +
      signals.commentedVideoIds.length +
      signals.views.length +
      signals.searches.length >
    0
  );
}

export { DAY_MS };
