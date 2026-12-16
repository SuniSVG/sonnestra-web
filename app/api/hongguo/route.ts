import { NextResponse, type NextRequest } from 'next/server';
import { HONGGUO_SECTIONS } from '@/config/hongguo';
import { loadSectionItems } from '@/lib/hongguo/store';
import { isLocale } from '@/lib/i18n/config';
import { PAGE_STEP } from '@/lib/hongguo/format';

/**
 * Trả về một lượt phim của một mục: /api/hongguo?section=<slug>&locale=vi|en|zh&offset=N&limit=50.
 * Chỉ đọc Supabase. Kết quả công khai nên CDN cache 15 phút.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const slug = sp.get('section') ?? '';
  const locale = sp.get('locale') ?? '';
  const offset = Math.max(0, Number.parseInt(sp.get('offset') ?? '0', 10) || 0);
  const limit = Math.min(PAGE_STEP, Math.max(1, Number.parseInt(sp.get('limit') ?? String(PAGE_STEP), 10) || PAGE_STEP));

  if (!HONGGUO_SECTIONS.some((s) => s.slug === slug) || !isLocale(locale)) {
    return NextResponse.json({ error: 'Yêu cầu không hợp lệ' }, { status: 400 });
  }
  try {
    const page = await loadSectionItems(slug, offset, limit, locale);
    return NextResponse.json(page, {
      headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=86400' },
    });
  } catch (err) {
    console.error('[hongguo] api lỗi:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Không đọc được dữ liệu' }, { status: 500 });
  }
}
