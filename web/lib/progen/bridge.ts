import { NextRequest, NextResponse } from "next/server";
import { getServerAuthUser, requireServerAdmin } from "@/lib/supabase/server";
import { BRIDGE_ERROR_MESSAGE, SAFE_HEADERS, bridgeBaseUrl, isProd } from "./config";

/**
 * Cầu nối tới Progen (lệnh `progen api`) để thử tạo video/ảnh Google Flow từ trang /progen.
 *
 * Chạy được khi:
 *  - PROGEN_ENABLED=1 (mặc định tắt, để không lộ chức năng tốn credit ra production)
 *  - người gọi là admin (kiểm tra ở server, không tin client)
 *  - PROGEN_BRIDGE_URL trỏ tới server Progen, bắt buộc https trên production
 *  - PROGEN_BRIDGE_TOKEN khớp với PROGEN_TOKEN bên Progen (bắt buộc trên production)
 *
 * Server Progen phải chạy trên máy đã cài Chrome và đăng nhập Google Flow.
 */

export * from "./validate";
export { bridgeBaseUrl, BRIDGE_ERROR_MESSAGE, SAFE_HEADERS };

export const FLOW_TEST_TIMEOUT_MS = 20_000;

export function isProgenEnabled(): boolean {
  return process.env.PROGEN_ENABLED === "1";
}

/** Chặn trước mọi route của /progen: tắt tính năng hoặc không phải admin thì 404 (không lộ sự tồn tại). */
export async function guardProgen(
  req: NextRequest,
): Promise<NextResponse | null> {
  if (!isProgenEnabled()) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Not found" } },
      { status: 404, headers: SAFE_HEADERS },
    );
  }
  const auth = await requireServerAdmin(req);
  if ("response" in auth) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Not found" } },
      { status: 404, headers: SAFE_HEADERS },
    );
  }
  return null;
}

export interface ProgenAccess {
  userId: string;
  isAdmin: boolean;
}

/**
 * Quyền dùng Artes 1.0: khách đăng nhập được tạo video; admin có thêm ảnh, kiểm tra trước và trạng thái hệ thống.
 * Tắt tính năng (PROGEN_ENABLED khác 1) thì 404; chưa đăng nhập thì 401.
 */
export async function progenAccess(
  req: NextRequest,
): Promise<{ denied: NextResponse } | ProgenAccess> {
  if (!isProgenEnabled()) {
    return { denied: NextResponse.json({ error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404, headers: SAFE_HEADERS }) };
  }
  const user = await getServerAuthUser(req);
  if (!user) {
    return {
      denied: NextResponse.json(
        { ok: false, code: "UNAUTHORIZED", message: "Vui lòng đăng nhập để dùng Artes 1.0." },
        { status: 401, headers: SAFE_HEADERS },
      ),
    };
  }
  return { userId: user.id, isAdmin: user.role === "admin" };
}

export function bridgeUnavailable(): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      code: "BRIDGE_NOT_CONFIGURED",
      message: "Chưa cấu hình PROGEN_BRIDGE_URL, hoặc progen api chưa chạy.",
    },
    { status: 503, headers: SAFE_HEADERS },
  );
}

/** Gọi server Progen. Trả về null nếu chưa cấu hình hoặc thiếu token trên production. */
export async function bridgeFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response | null> {
  const base = bridgeBaseUrl();
  if (!base) return null;
  const token = process.env.PROGEN_BRIDGE_TOKEN?.trim();
  // Production không bao giờ gọi bridge mà thiếu token.
  if (isProd() && !token) return null;
  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  return fetch(`${base}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(FLOW_TEST_TIMEOUT_MS),
  });
}

/** Đọc JSON từ server Progen. Lỗi được rút gọn, không lộ nội dung nội bộ của VPS. */
export async function bridgeJson(
  path: string,
  init: RequestInit = {},
): Promise<NextResponse> {
  try {
    const res = await bridgeFetch(path, init);
    if (!res) return bridgeUnavailable();
    const text = await res.text();
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      if (isProd()) console.error("progen: phản hồi không phải JSON", res.status, text.slice(0, 200));
      body = { ok: false, code: "BAD_BRIDGE_RESPONSE", message: BRIDGE_ERROR_MESSAGE };
    }
    return NextResponse.json(body, { status: res.status, headers: SAFE_HEADERS });
  } catch (err) {
    if (isProd()) console.error("progen: không kết nối được bridge", err);
    return NextResponse.json(
      { ok: false, code: "BRIDGE_UNREACHABLE", message: BRIDGE_ERROR_MESSAGE },
      { status: 502, headers: SAFE_HEADERS },
    );
  }
}
