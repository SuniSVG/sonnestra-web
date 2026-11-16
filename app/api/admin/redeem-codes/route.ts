import { NextRequest, NextResponse } from 'next/server';
import { requireServerAdmin } from '@/lib/supabase/server';
import { createRedeemCodesSchema, updateRedeemCodeSchema } from '@/lib/validations/api';
import { createRedeemCodes, listRedeemCodes, setRedeemCodeActive } from '@/lib/db/redeem';
import { formatRedeemCode } from '@/lib/redeem/format';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Danh sách mã quà tặng (mới nhất trước). */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;
    const codes = await listRedeemCodes();
    return NextResponse.json({ success: true, codes }, { headers: NO_STORE });
  } catch (error: unknown) {
    console.error('[api/admin/redeem-codes GET]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'REDEEM_LIST_FAILED', message: 'Không tải được danh sách mã quà tặng.' } },
      { status: 500 }
    );
  }
}

/** Tạo một mã tự đặt, hoặc sinh hàng loạt mã ngẫu nhiên. */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;

    const parsed = createRedeemCodesSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' } },
        { status: 400 }
      );
    }

    const actor = `admin:${auth.user.email || auth.user.id}`;
    const created = await createRedeemCodes(parsed.data, actor);
    return NextResponse.json({
      success: true,
      codes: created,
      display: created.map((c) => formatRedeemCode(c.code)),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'CODE_EXISTS') {
      return NextResponse.json(
        { error: { code: 'CODE_EXISTS', message: 'Mã này đã tồn tại. Hãy chọn mã khác.' } },
        { status: 409 }
      );
    }
    console.error('[api/admin/redeem-codes POST]', message || error);
    return NextResponse.json(
      { error: { code: 'REDEEM_CREATE_FAILED', message: 'Không tạo được mã quà tặng.' } },
      { status: 500 }
    );
  }
}

/** Bật hoặc thu hồi một mã. Mã đã nhận token không bị trừ lại, chỉ chặn lượt nhập mới. */
export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireServerAdmin(req);
    if ('response' in auth) return auth.response;

    const parsed = updateRedeemCodeSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' } },
        { status: 400 }
      );
    }

    const actor = `admin:${auth.user.email || auth.user.id}`;
    const row = await setRedeemCodeActive(parsed.data.id, parsed.data.active, actor);
    if (!row) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy mã.' } }, { status: 404 });
    }
    return NextResponse.json({ success: true, code: row });
  } catch (error: unknown) {
    console.error('[api/admin/redeem-codes PATCH]', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: { code: 'REDEEM_UPDATE_FAILED', message: 'Không cập nhật được mã.' } },
      { status: 500 }
    );
  }
}
