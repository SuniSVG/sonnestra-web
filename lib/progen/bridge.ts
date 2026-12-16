import { NextRequest, NextResponse } from "next/server";
import { requireServerAdmin } from "@/lib/supabase/server";

/**
 * Cầu nối tới Progen (lệnh `progen api`) để thử tạo video/ảnh Google Flow từ trang /progen.
 *
 * Chạy được khi:
 *  - PROGEN_ENABLED=1 (mặc định tắt, để không lộ chức năng tốn credit ra production)
 *  - người gọi là admin (kiểm tra ở server, không tin client)
 *  - PROGEN_BRIDGE_URL trỏ tới server Progen, ví dụ https://progen.sonnestra.io.vn
 *  - PROGEN_BRIDGE_TOKEN khớp với PROGEN_TOKEN bên Progen (bắt buộc khi dùng VPS)
 *
 * Server Progen phải chạy trên máy đã cài Chrome và đăng nhập Google Flow.
 */

export * from "./validate";

export const FLOW_TEST_TIMEOUT_MS = 20_000;

export function isProgenEnabled(): boolean {
  return process.env.PROGEN_ENABLED === "1";
}

export function bridgeBaseUrl(): string | null {
  const raw = process.env.PROGEN_BRIDGE_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}

/** Chặn trước mọi route của /progen: tắt tính năng hoặc không phải admin thì 404 (không lộ sự tồn tại). */
export async function guardProgen(
  req: NextRequest,
): Promise<NextResponse | null> {
  if (!isProgenEnabled()) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Not found" } },
      { status: 404 },
    );
  }
  const auth = await requireServerAdmin(req);
  if ("response" in auth) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Not found" } },
      { status: 404 },
    );
  }
  return null;
}

export function bridgeUnavailable(): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      code: "BRIDGE_NOT_CONFIGURED",
      message:
        "Chưa cấu hình PROGEN_BRIDGE_URL, hoặc progen api chưa chạy.",
    },
    { status: 503 },
  );
}

/** Gọi server Progen. Trả về null nếu chưa cấu hình. Gắn token nếu có PROGEN_BRIDGE_TOKEN. */
export async function bridgeFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response | null> {
  const base = bridgeBaseUrl();
  if (!base) return null;
  const headers = new Headers(init.headers);
  const token = process.env.PROGEN_BRIDGE_TOKEN?.trim();
  if (token) headers.set("authorization", `Bearer ${token}`);
  return fetch(`${base}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(FLOW_TEST_TIMEOUT_MS),
  });
}

/** Đọc JSON từ server Progen, lỗi kết nối trả về JSON có mã rõ ràng. */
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
      body = {
        ok: false,
        code: "BAD_BRIDGE_RESPONSE",
        message: text.slice(0, 200),
      };
    }
    return NextResponse.json(body, { status: res.status });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        code: "BRIDGE_UNREACHABLE",
        message: `Không kết nối được Progen: ${err instanceof Error ? err.message : String(err)}`,
      },
      { status: 502 },
    );
  }
}
