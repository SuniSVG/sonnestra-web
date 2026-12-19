import { check } from './assert.ts';
import { rankVideos, normalizeText, tokenize, type RankableVideo, type UserSignals } from '../lib/public-videos/ranking.ts';

const NOW = Date.parse('2026-12-08T00:00:00Z');
const DAY = 86_400_000;
const daysAgo = (d: number) => new Date(NOW - d * DAY).toISOString();

function video(id: string, title: string, o: Partial<RankableVideo> = {}): RankableVideo {
  return {
    id,
    title,
    description: '',
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    createdAt: daysAgo(1),
    ...o,
  };
}

const ids = (vs: RankableVideo[]) => vs.map((v) => v.id);
const emptySignals = (): UserSignals => ({ likedVideoIds: [], commentedVideoIds: [], views: [], searches: [] });

export function runPublicVideoRankingTests() {
  console.log('\n--- Testing Public Video Ranking (tab /videos) ---');

  // Chuẩn hóa tiếng Việt: bỏ dấu, đ thành d
  check(normalizeText('Đồng hồ Phiên Tòa') === 'dong ho phien toa', 'normalizeText phải bỏ dấu và đổi đ');
  check(tokenize('Video của Hà Nội 2026').includes('noi'), 'tokenize phải giữ từ có nghĩa');
  check(!tokenize('Video của Hà Nội').includes('cua'), 'tokenize phải bỏ từ rỗng');
  console.log('✓ Chuẩn hóa và tách từ tiếng Việt đúng');

  // Tìm kiếm không cần gõ dấu
  const pool = [
    video('a', 'Đồng hồ cát cổ'),
    video('b', 'Xe đạp địa hình'),
    video('c', 'Chuyện đồng quê', { description: 'đồng hồ nước' }),
  ];
  const found = ids(rankVideos({ videos: pool, sort: 'for-you', query: 'dong ho', signals: null, userId: null, now: NOW }));
  check(found[0] === 'a', `Gõ "dong ho" phải ra "Đồng hồ cát" đầu tiên, được ${found.join(',')}`);
  check(!found.includes('b'), 'Từ khóa không khớp không được xuất hiện');
  console.log('✓ Tìm kiếm không phân biệt dấu, khớp tiêu đề trước mô tả');

  // Khớp đủ từ khóa: video khớp nhiều từ hơn được xếp trước
  const multi = [video('x', 'Phiên tòa AI mở đầu'), video('y', 'Phiên họp thường niên')];
  const q2 = ids(rankVideos({ videos: multi, sort: 'for-you', query: 'phien toa ai', signals: null, userId: null, now: NOW }));
  check(q2[0] === 'x', 'Video khớp cả hai từ phải đứng trước');
  check(!q2.includes('y'), 'Video chỉ khớp một từ trong hai từ phải bị loại');
  console.log('✓ Khớp nhiều từ khóa được ưu tiên');

  // Thịnh hành (khách): lượt xem và độ mới cùng quyết định
  const hot = [
    video('old-big', 'Video cũ', { viewCount: 5000, createdAt: daysAgo(200) }),
    video('new-small', 'Video mới', { viewCount: 20, createdAt: daysAgo(0) }),
    video('mid', 'Video vừa', { viewCount: 800, createdAt: daysAgo(3) }),
  ];
  const trending = ids(rankVideos({ videos: hot, sort: 'for-you', query: '', signals: null, userId: null, now: NOW }));
  check(trending[0] === 'mid', `Thịnh hành phải cân bằng lượt xem và độ mới, được ${trending.join(',')}`);
  console.log('✓ Thịnh hành cân bằng lượt xem và độ mới');

  // Sắp xếp rõ ràng
  check(ids(rankVideos({ videos: hot, sort: 'views', query: '', signals: null, userId: null, now: NOW }))[0] === 'old-big', 'Sắp theo lượt xem sai');
  check(ids(rankVideos({ videos: hot, sort: 'new', query: '', signals: null, userId: null, now: NOW }))[0] === 'new-small', 'Sắp theo mới nhất sai');
  console.log('✓ Sắp xếp theo lượt xem và mới nhất đúng');

  // Cá nhân hóa: người thích video về biển sẽ thấy video biển, dù video rừng có nhiều lượt xem hơn
  const catalog = [
    video('sea', 'Biển Nha Trang buổi sáng', { viewCount: 500, likeCount: 40, createdAt: daysAgo(2) }),
    video('forest', 'Rừng Tam Đảo mùa thu', { viewCount: 9000, likeCount: 100, createdAt: daysAgo(2) }),
    video('sea2', 'Hoàng hôn trên biển', { viewCount: 300, createdAt: daysAgo(2) }),
  ];
  const beach = { ...emptySignals(), likedVideoIds: ['sea'], searches: [{ query: 'biển', createdAt: daysAgo(0) }] };
  const personal = ids(rankVideos({ videos: catalog, sort: 'for-you', query: '', signals: beach, userId: 'u1', now: NOW }));
  check(personal[0] === 'sea', `Người thích biển phải thấy video biển đầu tiên, được ${personal.join(',')}`);
  check(personal.indexOf('forest') > personal.indexOf('sea2'), 'Video rừng không liên quan phải xếp sau video biển');
  console.log('✓ Cá nhân hóa theo lượt thích và tìm kiếm');

  // Đã xem hết thì bị đẩy xuống, nhưng vẫn còn trong danh sách
  const seenSignals = { ...emptySignals(), likedVideoIds: ['sea'], views: [{ videoId: 'sea2', progress: 1, createdAt: daysAgo(0) }] };
  const seen = ids(rankVideos({ videos: catalog, sort: 'for-you', query: '', signals: seenSignals, userId: 'u1', now: NOW }));
  check(seen.includes('sea2'), 'Video đã xem vẫn phải có trong danh sách');
  check(seen.indexOf('sea2') > seen.indexOf('sea'), 'Video đã xem hết phải xuống sau video chưa xem');
  console.log('✓ Video đã xem hết bị đẩy xuống');

  // Ổn định trong ngày: cùng người, cùng ngày, thứ tự không đổi
  const a1 = ids(rankVideos({ videos: catalog, sort: 'for-you', query: '', signals: beach, userId: 'u1', now: NOW }));
  const a2 = ids(rankVideos({ videos: catalog, sort: 'for-you', query: '', signals: beach, userId: 'u1', now: NOW + 3600_000 }));
  check(a1.join(',') === a2.join(','), 'Thứ tự trong cùng một ngày phải ổn định');
  console.log('✓ Thứ tự feed ổn định trong ngày');

  // Chưa có tín hiệu thì dùng thịnh hành, không lỗi
  const cold = ids(rankVideos({ videos: catalog, sort: 'for-you', query: '', signals: emptySignals(), userId: 'u2', now: NOW }));
  check(cold.length === catalog.length, 'Người mới phải nhận đủ danh sách');
  console.log('✓ Người mới không có tín hiệu vẫn có danh sách');
}
