import { NextResponse, type NextRequest } from 'next/server';
import { HONGGUO_SECTIONS } from '@/config/hongguo';
import { loadSectionItems, searchSeries } from '@/lib/hongguo/store';
import { isLocale } from '@/lib/i18n/config';
import { PAGE_STEP, normalizeSearchQuery } from '@/lib/hongguo/format';

// CDN giữ 5 phút. Chỉ cho phép dùng bản cũ thêm 60 giây khi đang tải lại, để dữ liệu sau khi đồng bộ hiện ra nhanh.
const CACHE_HEADERS = { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60' };

function badRequest() {
  return NextResponse.json({ error: 'Yêu cầu không hợp lệ' }, { status: 400 });
}

/**
 * Hai kiểu yêu cầu, đều có locale=vi|en|zh, offset=N, limit (tối đa PAGE_STEP):
 * - /api/hongguo?section=<slug>: một lượt phim của một mục.
 * - /api/hongguo?q=<từ khóa>: tìm phim theo tên trên toàn bộ danh sách.
 * Chỉ đọc Supabase. Kết quả công khai nên CDN cache 15 phút.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const locale = sp.get('locale') ?? '';
  const offset = Math.max(0, Number.parseInt(sp.get('offset') ?? '0', 10) || 0);
  const limit = Math.min(PAGE_STEP, Math.max(1, Number.parseInt(sp.get('limit') ?? String(PAGE_STEP), 10) || PAGE_STEP));

  if (!isLocale(locale)) return badRequest();

  const rawQuery = sp.get('q');
  if (rawQuery !== null) {
    try {
      const q = normalizeSearchQuery(rawQuery);
      const page = await searchSeries(q, offset, limit, locale);
      return NextResponse.json(page, { headers: CACHE_HEADERS });
    } catch (err) {
      console.error('[hongguo] tìm kiếm lỗi:', err instanceof Error ? err.message : err);
      return NextResponse.json({ error: 'Không đọc được dữ liệu' }, { status: 500 });
    }
  }

  const slug = sp.get('section') ?? '';
  if (!HONGGUO_SECTIONS.some((s) => s.slug === slug)) return badRequest();
  try {
    const page = await loadSectionItems(slug, offset, limit, locale);
    return NextResponse.json(page, { headers: CACHE_HEADERS });
  } catch (err) {
    console.error('[hongguo] api lỗi:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Không đọc được dữ liệu' }, { status: 500 });
  }
}
