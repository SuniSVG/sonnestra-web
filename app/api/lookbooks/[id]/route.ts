import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';
import { generateMediaUrl } from '@/lib/storage';

/**
 * Trạng thái và ảnh của một lookbook. Ảnh trả về là URL có chữ ký (hết hạn sau 10 phút),
 * tạo ngay trên server nên không lộ STORAGE_SECRET cho trình duyệt.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireServerUser(req);
  if ('response' in authResult) return authResult.response;
  const { user } = authResult;

  const { id } = await params;
  const job = await getJobById(id);
  if (!job || !job.options?.lookbook) {
    return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy lookbook này' } }, { status: 404 });
  }
  if (job.user_id !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Bạn không có quyền xem lookbook này' } }, { status: 403 });
  }

  let items: Array<{ id: string; outfit?: string; file?: string; error?: string }> = [];
  if (job.result_text) {
    try {
      const parsed = JSON.parse(job.result_text);
      items = Array.isArray(parsed?.items) ? parsed.items : [];
    } catch {
      items = [];
    }
  }

  return NextResponse.json({
    id: job.id,
    status: job.status,
    error: job.error ?? null,
    outfits: job.options.lookbook.outfits,
    items: items.map((it) => ({
      id: it.id,
      outfit: it.outfit ?? null,
      url: it.file ? generateMediaUrl(it.file) : null,
      error: it.error ?? null,
    })),
  });
}
