import path from "node:path";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { bridgeFetch, SAFE_HEADERS } from "./bridge";
import { estimateCredit } from "./credit";
import type { FlowTestGenerateInput } from "./validate";

/**
 * Artes 1.0 cho khách hàng: mỗi việc được ghi trong bảng progen_jobs, trừ credit trước khi
 * gửi sang VPS, và hoàn credit (đúng một lần) nếu việc không được nhận hoặc bị lỗi.
 * Khách chỉ thấy việc và file của chính mình; lỗi chi tiết và tên project không trả về.
 */

export type RowStatus = "pending" | "queued" | "running" | "completed" | "failed";

export interface ProgenRow {
  id: string;
  user_id: string;
  bridge_job_id: string | null;
  model: string;
  ratio: string;
  duration: number;
  prompt: string;
  cost: number;
  status: RowStatus;
  files: string[];
  charged: boolean;
  refunded: boolean;
  created_at: string;
}

/** Số việc tối đa một khách được có đang chạy/chờ cùng lúc. */
export const CUSTOMER_MAX_ACTIVE = 2;
/** Việc còn ở trạng thái pending quá lâu (server lỗi giữa chừng) sẽ được tự hoàn. */
const STALE_PENDING_MS = 5 * 60 * 1000;

const ACTIVE: RowStatus[] = ["pending", "queued", "running"];
const COLUMNS =
  "id,user_id,bridge_job_id,model,ratio,duration,prompt,cost,status,files,charged,refunded,created_at";

export class ProgenBillingError extends Error {}

function db() {
  return getSupabaseAdmin();
}

function fail(status: number, code: string, message: string): NextResponse {
  return NextResponse.json({ ok: false, code, message }, { status, headers: SAFE_HEADERS });
}

const baseName = (p: string) => path.basename(String(p));

async function countActive(userId: string): Promise<number> {
  const { count, error } = await db()
    .from("progen_jobs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .in("status", ACTIVE);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function insertPending(
  userId: string,
  input: { model: string; ratio: string; duration: number; prompt: string; cost: number },
): Promise<ProgenRow> {
  const { data, error } = await db()
    .from("progen_jobs")
    .insert({
      user_id: userId,
      model: input.model,
      ratio: input.ratio,
      duration: input.duration,
      prompt: input.prompt,
      cost: input.cost,
      kind: "video",
      status: "pending",
    })
    .select(COLUMNS)
    .single();
  if (error || !data) throw new Error(error?.message ?? "INSERT_FAILED");
  return data as ProgenRow;
}

async function debit(userId: string, cost: number, rowId: string): Promise<void> {
  const { error } = await db().rpc("progen_debit", { p_user: userId, p_cost: cost, p_row: rowId });
  if (error) {
    if (error.message.includes("INSUFFICIENT_CREDITS")) throw new ProgenBillingError("INSUFFICIENT_CREDITS");
    throw new Error(error.message);
  }
}

/** Hoàn credit (nếu đã trừ) và đánh dấu việc lỗi. Gọi nhiều lần vẫn chỉ hoàn một lần. */
async function refundRow(rowId: string): Promise<void> {
  const { error } = await db().rpc("progen_refund", { p_progen_job: rowId });
  if (error) throw new Error(error.message);
}

async function setQueued(rowId: string, bridgeJobId: string): Promise<void> {
  await db()
    .from("progen_jobs")
    .update({ bridge_job_id: bridgeJobId, status: "queued", updated_at: new Date().toISOString() })
    .eq("id", rowId);
}

async function deleteRow(rowId: string): Promise<void> {
  await db().from("progen_jobs").delete().eq("id", rowId);
}

/** Tạo video cho khách: kiểm tra, trừ credit, gửi sang VPS; lỗi thì hoàn credit. */
export async function customerGenerate(userId: string, input: FlowTestGenerateInput): Promise<NextResponse> {
  if (input.kind !== "video") {
    return fail(403, "VIDEO_ONLY", "Artes 1.0 hiện chỉ tạo video.");
  }
  const duration = input.duration ?? 0;
  const cost = estimateCredit(input.model, duration);
  if (cost === null) {
    return fail(400, "INVALID_INPUT", "Model hoặc thời lượng không hợp lệ.");
  }

  try {
    if ((await countActive(userId)) >= CUSTOMER_MAX_ACTIVE) {
      return fail(429, "TOO_MANY_ACTIVE", `Bạn đang có ${CUSTOMER_MAX_ACTIVE} video đang tạo. Vui lòng đợi xong rồi gửi thêm.`);
    }
  } catch {
    return fail(500, "SERVER_ERROR", "Không kiểm tra được hàng chờ. Vui lòng thử lại.");
  }

  let row: ProgenRow;
  try {
    row = await insertPending(userId, {
      model: input.model,
      ratio: input.ratio,
      duration,
      prompt: input.prompt,
      cost,
    });
  } catch {
    return fail(500, "SERVER_ERROR", "Không tạo được yêu cầu. Vui lòng thử lại.");
  }

  try {
    await debit(userId, cost, row.id);
  } catch (err) {
    await deleteRow(row.id).catch(() => undefined);
    if (err instanceof ProgenBillingError) {
      return fail(402, "INSUFFICIENT_CREDITS", `Số dư credit không đủ (cần ${cost} credit).`);
    }
    return fail(500, "BILLING_ERROR", "Không trừ được credit, chưa tạo video. Vui lòng thử lại.");
  }

  let bridgeJobId: string | null = null;
  try {
    const res = await bridgeFetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "video",
        prompt: input.prompt,
        model: input.model,
        ratio: input.ratio,
        duration,
        reference_ids: input.reference_ids,
        // Khách luôn gửi thật: không có bước kiểm tra trước (bước đó chỉ dành cho admin).
        auto_confirm: true,
      }),
    });
    if (res && res.ok) {
      const body = (await res.json().catch(() => null)) as { job_id?: unknown } | null;
      if (typeof body?.job_id === "string") bridgeJobId = body.job_id;
    }
  } catch {
    bridgeJobId = null;
  }

  if (!bridgeJobId) {
    await refundRow(row.id).catch(() => undefined);
    return fail(502, "BRIDGE_UNAVAILABLE", "Chưa gửi được yêu cầu tới máy tạo video. Credit đã được hoàn lại, vui lòng thử lại sau.");
  }

  await setQueued(row.id, bridgeJobId).catch(() => undefined);
  return NextResponse.json({ ok: true, job_id: row.id, status: "queued" }, { status: 202, headers: SAFE_HEADERS });
}

export async function listRows(userId: string, limit = 30): Promise<ProgenRow[]> {
  const { data, error } = await db()
    .from("progen_jobs")
    .select(COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as ProgenRow[];
}

export async function getRow(userId: string, rowId: string): Promise<ProgenRow | null> {
  const { data, error } = await db()
    .from("progen_jobs")
    .select(COLUMNS)
    .eq("id", rowId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as ProgenRow | null) ?? null;
}

/** Khách chỉ tải được file nằm trong việc của chính mình. */
export async function ownsFile(userId: string, name: string): Promise<boolean> {
  const { data, error } = await db()
    .from("progen_jobs")
    .select("id")
    .eq("user_id", userId)
    .contains("files", [name])
    .limit(1)
    .maybeSingle();
  if (error) return false;
  return !!data;
}

/** Cập nhật các việc chưa xong theo trạng thái trên VPS. Lỗi của một việc không làm hỏng cả danh sách. */
export async function syncRows(rows: ProgenRow[]): Promise<ProgenRow[]> {
  const out: ProgenRow[] = [];
  for (const row of rows) {
    let current = row;
    try {
      const age = Date.now() - new Date(row.created_at).getTime();
      if (row.status === "pending" && age > STALE_PENDING_MS) {
        await refundRow(row.id);
        current = { ...row, status: "failed", refunded: row.charged };
      } else if ((row.status === "queued" || row.status === "running") && row.bridge_job_id) {
        const res = await bridgeFetch(`/api/jobs/${encodeURIComponent(row.bridge_job_id)}`);
        if (res && res.ok) {
          const body = (await res.json().catch(() => null)) as {
            job?: { status?: string; result?: { files?: unknown[] } };
          } | null;
          const remote = body?.job?.status;
          if (remote === "running" || remote === "queued") {
            if (remote !== row.status) {
              await db().from("progen_jobs").update({ status: remote, updated_at: new Date().toISOString() }).eq("id", row.id);
              current = { ...row, status: remote };
            }
          } else if (remote === "completed") {
            const files = (body?.job?.result?.files ?? []).map((f) => baseName(String(f)));
            await db()
              .from("progen_jobs")
              .update({ status: "completed", files, updated_at: new Date().toISOString() })
              .eq("id", row.id);
            current = { ...row, status: "completed", files };
          } else if (remote === "failed") {
            await refundRow(row.id);
            current = { ...row, status: "failed", refunded: row.charged };
          }
        }
      }
    } catch (err) {
      if (process.env.NODE_ENV === "production") console.error("progen: đồng bộ việc lỗi", err);
    }
    out.push(current);
  }
  return out;
}

/** Dạng việc gửi cho khách. Không có project, tài khoản hay thông điệp lỗi nội bộ. */
export function customerView(row: ProgenRow) {
  const failed = row.status === "failed";
  return {
    id: row.id,
    kind: "video" as const,
    status: row.status === "pending" ? ("queued" as const) : row.status,
    createdAt: row.created_at,
    prompt: row.prompt,
    model: row.model,
    ratio: row.ratio,
    duration: row.duration,
    cost: row.cost,
    auto_confirm: true,
    files: row.files,
    error: failed
      ? {
          message: row.refunded
            ? "Tạo video không thành công. Credit đã được hoàn lại."
            : "Tạo video không thành công. Vui lòng thử lại sau.",
        }
      : undefined,
  };
}
