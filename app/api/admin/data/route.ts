import { NextRequest, NextResponse } from 'next/server';
import {
  getAllOrders,
  getProviderKeys,
  getAuditLogs,
  getTranslateJobRows,
} from '@/lib/db';
import { requireServerAdmin } from '@/lib/supabase/server';
import { buildKeyHealth, type KeyHealthRow } from '@/lib/admin/key-health';
import { shapeTranslateJob, summarizeTranslateJobs } from '@/lib/admin/translate-queue';

export async function GET(req: NextRequest) {
  try {
    // Xác thực quyền Admin từ phiên Supabase & bảng profiles
    const authResult = await requireServerAdmin(req);
    if ('response' in authResult) {
      return authResult.response;
    }

    const orders = await getAllOrders();
    const rawKeys = await getProviderKeys();
    const auditLogs = await getAuditLogs();
    const translateRows = await getTranslateJobRows();
    const translateJobs = translateRows.map(shapeTranslateJob);

    // Che mờ toàn bộ khóa bí mật: chỉ hiển thị 4 ký tự đầu và 4 ký tự cuối.
    // Không bao giờ trả về key_encrypted; chỉ dùng để tạo chuỗi che mờ.
    const maskedOf = (val: string) =>
      val.length > 8 ? `${val.substring(0, 4)}••••••••${val.substring(val.length - 4)}` : '••••••••';

    const healthRows: KeyHealthRow[] = rawKeys.map((k) => ({
      id: k.id,
      provider: k.provider,
      label: k.label,
      enabled: k.enabled,
      in_flight: k.in_flight,
      max_concurrent: k.max_concurrent,
      cooldown_until: k.cooldown_until ?? null,
      cooldown_reason: k.cooldown_reason ?? null,
      ok_count: k.ok_count ?? null,
      quota_hits: k.quota_hits ?? null,
      last_used_at: k.last_used_at ?? null,
      last_error: k.last_error ?? null,
    }));
    const health = buildKeyHealth(healthRows);
    const maskedById = new Map(rawKeys.map((k) => [k.id, maskedOf(k.key_encrypted || '')]));

    const maskedKeys = health.keys.map((k) => ({
      id: k.id,
      provider: k.provider,
      label: k.label,
      maskedKey: maskedById.get(k.id) ?? '••••••••',
      status: k.status,
      reason: k.reason,
      enabled: k.status !== 'disabled',
      maxConcurrent: k.maxConcurrent,
      inFlight: k.inFlight,
      okCount: k.okCount,
      quotaHits: k.quotaHits,
      lastUsedAt: k.lastUsedAt,
      cooldownUntil: k.cooldownUntil,
      lastError: k.lastError,
    }));

    return NextResponse.json({
      success: true,
      orders,
      keys: maskedKeys,
      health: health.providers,
      translateJobs,
      translateSummary: summarizeTranslateJobs(translateJobs),
      auditLogs,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi tải dữ liệu quản trị';
    return NextResponse.json(
      { error: { code: 'ADMIN_DATA_FETCH_FAILED', message } },
      { status: 500 }
    );
  }
}
