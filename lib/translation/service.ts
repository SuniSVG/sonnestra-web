import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { translateTokenCost, TRANSLATE_MAX_SECONDS } from '@/config/pricing';

/**
 * Dịch video (LocalSub). Phần nhận dạng và dịch chạy trong trình duyệt của người dùng,
 * nên server không nhận file video. Server chỉ trừ token và quyết toán tác vụ.
 */

const LANG_RE = /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/;

export const translateDebitSchema = z
  .object({
    durationSeconds: z.number().positive().max(TRANSLATE_MAX_SECONDS),
    sourceLang: z.string().regex(LANG_RE, 'Mã ngôn ngữ nguồn không hợp lệ'),
    targetLang: z.string().regex(LANG_RE, 'Mã ngôn ngữ đích không hợp lệ'),
    fileName: z.string().max(255).optional().default(''),
  })
  .refine((d) => d.sourceLang.toLowerCase() !== d.targetLang.toLowerCase(), {
    message: 'Ngôn ngữ nguồn và đích phải khác nhau',
    path: ['targetLang'],
  });

export const translateSettleSchema = z.object({
  status: z.enum(['done', 'failed']),
  error: z.string().max(500).optional(),
});

export interface DebitResult {
  jobId: string;
  creditCost: number;
  newBalance: number;
}

export class TranslationError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

function mapRpcError(message: string): TranslationError {
  if (message.includes('INSUFFICIENT_CREDITS')) {
    return new TranslationError(402, 'INSUFFICIENT_CREDITS', 'Số dư token không đủ để dịch video này.');
  }
  if (message.includes('MAX_CONCURRENT_EXCEEDED')) {
    return new TranslationError(429, 'MAX_CONCURRENT_EXCEEDED', 'Bạn đang có một video dịch chạy. Hãy đợi nó xong hoặc dừng nó trước.');
  }
  if (message.includes('JOB_NOT_FOUND')) {
    return new TranslationError(404, 'NOT_FOUND', 'Không tìm thấy tác vụ dịch này.');
  }
  return new TranslationError(500, 'TRANSLATION_FAILED', 'Không tạo được tác vụ dịch video.');
}

/** Tính chi phí ở server theo thời lượng khai báo rồi trừ token trong một transaction. */
export async function debitTranslation(
  userId: string,
  input: z.infer<typeof translateDebitSchema>
): Promise<DebitResult> {
  const cost = translateTokenCost(input.durationSeconds);
  const { data, error } = await getSupabaseAdmin().rpc('debit_translation_job', {
    p_user_id: userId,
    p_cost: cost,
    p_source_lang: input.sourceLang,
    p_target_lang: input.targetLang,
    p_duration: Math.round(input.durationSeconds * 100) / 100,
    p_file_name: input.fileName ?? '',
  });
  if (error) {
    console.error('[translation debit]', error.message);
    throw mapRpcError(error.message);
  }
  const row = data as { job_id: string; new_balance: number; deducted: number };
  return { jobId: row.job_id, creditCost: row.deducted, newBalance: row.new_balance };
}

/** Đóng tác vụ: done khi dịch xong, failed để hoàn token (hệ thống cũng tự hoàn khi treo quá 3 giờ). */
export async function settleTranslation(
  userId: string,
  jobId: string,
  status: 'done' | 'failed',
  error?: string
): Promise<{ status: string; balance: number }> {
  const { data, error: rpcError } = await getSupabaseAdmin().rpc('settle_translation_job', {
    p_job_id: jobId,
    p_user_id: userId,
    p_status: status,
    p_error: error ?? null,
  });
  if (rpcError) {
    console.error('[translation settle]', rpcError.message);
    throw mapRpcError(rpcError.message);
  }
  const row = data as { status: string; balance: number };
  return { status: row.status, balance: row.balance };
}
