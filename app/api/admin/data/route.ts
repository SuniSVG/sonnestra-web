import { NextRequest, NextResponse } from 'next/server';
import {
  getAllOrders,
  getProviderKeys,
  getAuditLogs,
} from '@/lib/db';
import { requireServerAdmin } from '@/lib/supabase/server';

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

    // Che mờ toàn bộ khóa bí mật: chỉ hiển thị 4 ký tự đầu và 4 ký tự cuối
    const maskedKeys = rawKeys.map((k) => {
      const val = k.key_encrypted || '';
      const masked =
        val.length > 8
          ? `${val.substring(0, 4)}••••••••${val.substring(val.length - 4)}`
          : '••••••••';
      return {
        id: k.id,
        provider: k.provider,
        label: k.label,
        maskedKey: masked,
        enabled: k.enabled,
        maxConcurrent: k.max_concurrent,
        inFlight: k.in_flight,
        cooldownUntil: k.cooldown_until,
        lastError: k.last_error,
        updatedAt: k.updated_at,
      };
    });

    return NextResponse.json({
      success: true,
      orders,
      keys: maskedKeys,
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
