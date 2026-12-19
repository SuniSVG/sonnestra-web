import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin } from '@/lib/supabase/server';
import { filmDeleteQuerySchema, filmListQuerySchema } from '@/lib/validations/admin-films';
import { FILM_SIG_HEADER, FILM_TS_HEADER, signDeleteRequest, signListRequest } from '@/lib/film/upload-ticket';

/** Liệt kê file phim đã có trên VPS cho một job. VPS yêu cầu chữ ký nên route này chỉ đi qua server. Chỉ admin. */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;

    const secret = process.env.N8N_WEBHOOK_SECRET;
    const base = process.env.INGEST_PUBLIC_URL?.replace(/\/+$/, '');
    if (!secret || secret.length < 32 || !base) {
      return NextResponse.json(
        { error: { code: 'MISCONFIGURED', message: 'Chưa cấu hình dịch vụ nhận file trên VPS.' } },
        { status: 500 }
      );
    }

    const parsed = filmListQuerySchema.safeParse({ jobId: req.nextUrl.searchParams.get('jobId') ?? '' });
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } },
        { status: 400 }
      );
    }
    const { jobId } = parsed.data;

    // Chữ ký ràng buộc đúng đường dẫn mà VPS nhìn thấy (sau khi nginx bỏ /ingest/).
    const pathname = `/admin/films/${jobId}`;
    const ts = Math.floor(Date.now() / 1000);
    const upstream = await fetch(`${base}${pathname}`, {
      headers: { [FILM_TS_HEADER]: String(ts), [FILM_SIG_HEADER]: signListRequest(secret, ts, pathname) },
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    const body = await upstream.json().catch(() => null);
    if (!upstream.ok || !body) {
      console.error('[admin/films] VPS trả về', upstream.status);
      return NextResponse.json({ error: { code: 'LIST_FAILED', message: 'Không lấy được danh sách file từ VPS.' } }, { status: 502 });
    }
    return NextResponse.json({ files: body.files ?? [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi lấy danh sách';
    console.error('[admin/films]', message);
    return NextResponse.json({ error: { code: 'LIST_FAILED', message: 'Không lấy được danh sách file. Vui lòng thử lại.' } }, { status: 500 });
  }
}

/**
 * Xóa một file phim của job trên VPS. Chỉ admin. Chữ ký ràng buộc đúng đường dẫn file; VPS chỉ xóa khi job
 * còn đang chờ hoặc đang dựng phim (cùng điều kiện với upload).
 */
export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;

    const secret = process.env.N8N_WEBHOOK_SECRET;
    const base = process.env.INGEST_PUBLIC_URL?.replace(/\/+$/, '');
    if (!secret || secret.length < 32 || !base) {
      return NextResponse.json(
        { error: { code: 'MISCONFIGURED', message: 'Chưa cấu hình dịch vụ nhận file trên VPS.' } },
        { status: 500 }
      );
    }

    const parsed = filmDeleteQuerySchema.safeParse({
      jobId: req.nextUrl.searchParams.get('jobId') ?? '',
      file: req.nextUrl.searchParams.get('file') ?? '',
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' } },
        { status: 400 }
      );
    }
    const { jobId, file } = parsed.data;

    const pathname = `/admin/films/${jobId}/${file}`;
    const ts = Math.floor(Date.now() / 1000);
    const upstream = await fetch(`${base}${pathname}`, {
      method: 'DELETE',
      headers: { [FILM_TS_HEADER]: String(ts), [FILM_SIG_HEADER]: signDeleteRequest(secret, ts, pathname) },
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });

    if (upstream.status === 404) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File không còn trên VPS hoặc job đã dựng xong, không xóa được.' } },
        { status: 404 }
      );
    }
    if (!upstream.ok) {
      console.error('[admin/films] VPS xóa file lỗi, mã', upstream.status);
      return NextResponse.json({ error: { code: 'DELETE_FAILED', message: 'Không xóa được file trên VPS.' } }, { status: 502 });
    }
    return NextResponse.json({ ok: true, file });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi xóa file';
    console.error('[admin/films] xóa', message);
    return NextResponse.json({ error: { code: 'DELETE_FAILED', message: 'Không xóa được file. Vui lòng thử lại.' } }, { status: 500 });
  }
}
