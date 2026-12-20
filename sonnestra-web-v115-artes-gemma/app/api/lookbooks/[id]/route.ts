import { NextRequest, NextResponse } from 'next/server';
import { getJobById } from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';
import { generateMediaUrl } from '@/lib/storage';
import { lookbookVideoCreditCost, type LookGraphInput } from '@/lib/lookbook-graph';

/** Danh sách bộ đồ: lấy từ form cũ, hoặc từ node flat-lay trong graph. */
function outfitsOf(lb: { outfits?: string[]; graph?: { nodes: Array<{ type: string; params: Record<string, unknown> }> } }): string[] {
  if (lb.outfits?.length) return lb.outfits;
  const flat = lb.graph?.nodes.find((n) => n.type === 'flatlay');
  return Array.isArray(flat?.params.outfits) ? (flat!.params.outfits as string[]) : [];
}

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

  let items: Array<{ id: string; nodeId?: string; kind?: string; outfit?: string; file?: string; error?: string; skipped?: boolean }> = [];
  if (job.result_text) {
    try {
      const parsed = JSON.parse(job.result_text);
      items = Array.isArray(parsed?.items) ? parsed.items : [];
    } catch {
      items = [];
    }
  }

  // Trạng thái phim (n8n): chỉ trả về video đã có khóa file, không lộ dữ liệu nội bộ
  const rawFilm = (job.options as unknown as { film?: { status?: string; error?: string | null; videos?: Array<{ nodeId?: string; outfit?: string; file?: string; durationSec?: number }> } }).film;
  const film = rawFilm
    ? {
        status: rawFilm.status ?? null,
        error: rawFilm.error ?? null,
        videos: (rawFilm.videos ?? [])
          .filter((v) => typeof v.file === 'string' && v.file.length > 0)
          .map((v) => ({
            nodeId: v.nodeId ?? null,
            outfit: v.outfit ?? null,
            durationSec: v.durationSec ?? null,
            url: generateMediaUrl(v.file!),
          })),
      }
    : null;

  // Worker VPS đưa job về hàng đợi khi hết quota HF (status 'queued' kèm error) và chạy tiếp từ cache.
  // Chỉ trả cờ và số lần chạy, không trả chuỗi lỗi nội bộ của lần chờ.
  const requeued = (job.status === 'queued' || job.status === 'running') && Boolean(job.error);
  const finished = job.status === 'done' || job.status === 'failed' || job.status === 'refunded';

  return NextResponse.json({
    id: job.id,
    status: job.status,
    error: finished ? job.error ?? null : null,
    requeued,
    attempts: job.attempts ?? 0,
    film,
    filmCost: lookbookVideoCreditCost(((job.options.lookbook as unknown as { graph?: unknown }).graph ?? { version: 1, nodes: [] }) as LookGraphInput),
    outfits: outfitsOf(job.options.lookbook),
    items: items.map((it) => ({
      id: it.id,
      nodeId: it.nodeId ?? null,
      kind: it.kind ?? null,
      outfit: it.outfit ?? null,
      url: it.file ? generateMediaUrl(it.file) : null,
      error: it.error ?? null,
      skipped: Boolean(it.skipped),
    })),
  });
}
