import { NextRequest, NextResponse } from "next/server";
import { requireServerAdmin } from "@/lib/supabase/server";

/**
 * Cầu nối tới sonnestra-mcp (lệnh `sonnestra-mcp web`) để thử tạo video/ảnh Google Flow từ trang /test.
 *
 * Chạy được khi:
 *  - SONNESTRA_FLOW_TEST_ENABLED=1 (mặc định tắt, để không lộ chức năng tốn credit ra production)
 *  - người gọi là admin (kiểm tra ở server, không tin client)
 *  - SONNESTRA_MCP_TEST_URL trỏ tới server sonnestra-mcp, ví dụ http://127.0.0.1:3100 (local) hoặc https://mcp.ten-mien.com (VPS)
 *  - SONNESTRA_MCP_TEST_TOKEN khớp với SONNESTRA_TEST_TOKEN bên sonnestra-mcp (bắt buộc khi dùng VPS)
 *
 * Server sonnestra-mcp phải chạy trên máy đã cài Chrome và đăng nhập Google Flow.
 */

export * from "./validate";

export const FLOW_TEST_TIMEOUT_MS = 20_000;

export function isFlowTestEnabled(): boolean {
  return process.env.SONNESTRA_FLOW_TEST_ENABLED === "1";
}

export function bridgeBaseUrl(): string | null {
  const raw = process.env.SONNESTRA_MCP_TEST_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}

/** Chặn trước mọi route của /test: tắt tính năng hoặc không phải admin thì 404 (không lộ sự tồn tại). */
export async function guardFlowTest(
  req: NextRequest,
): Promise<NextResponse | null> {
  if (!isFlowTestEnabled()) {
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
        "Chưa cấu hình SONNESTRA_MCP_TEST_URL, hoặc sonnestra-mcp web chưa chạy.",
    },
    { status: 503 },
  );
}

/** Gọi server sonnestra-mcp. Trả về null nếu chưa cấu hình. Gắn token nếu có SONNESTRA_MCP_TEST_TOKEN. */
export async function bridgeFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response | null> {
  const base = bridgeBaseUrl();
  if (!base) return null;
  const headers = new Headers(init.headers);
  const token = process.env.SONNESTRA_MCP_TEST_TOKEN?.trim();
  if (token) headers.set("authorization", `Bearer ${token}`);
  return fetch(`${base}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(FLOW_TEST_TIMEOUT_MS),
  });
}

/** Đọc JSON từ server sonnestra-mcp, lỗi kết nối trả về JSON có mã rõ ràng. */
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
        message: `Không kết nối được sonnestra-mcp: ${err instanceof Error ? err.message : String(err)}`,
      },
      { status: 502 },
    );
  }
}
