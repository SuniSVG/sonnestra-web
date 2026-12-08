import type { SupabaseClient } from '@supabase/supabase-js';
import { REFERENCE_BUCKET } from '@/lib/validations/api';
export { WIPE_CONFIRM, ACCOUNT_CONFIRM } from './confirm';

export type PurgeMode = 'wipe' | 'account';

/** Số job đang chờ hoặc đang chạy. Phải bằng 0 mới được xóa, để worker không ghi file sau khi xóa. */
export async function activeJobCount(admin: SupabaseClient, userId: string): Promise<number> {
  const { count, error } = await admin
    .from('jobs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .in('status', ['queued', 'running']);
  if (error) throw new Error(`Không đọc được job: ${error.message}`);
  return count ?? 0;
}

export async function jobIdsOf(admin: SupabaseClient, userId: string): Promise<string[]> {
  const ids: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from('jobs')
      .select('id')
      .eq('user_id', userId)
      .order('id')
      .range(from, from + 999);
    if (error) throw new Error(`Không đọc được danh sách job: ${error.message}`);
    ids.push(...(data ?? []).map((j) => String(j.id)));
    if (!data || data.length < 1000) break;
  }
  return ids;
}

/** Liệt kê mọi file trong một thư mục của bucket (đi sâu vào thư mục con). */
async function listFilesUnder(admin: SupabaseClient, bucket: string, prefix: string): Promise<string[]> {
  const files: string[] = [];
  const stack = [prefix];
  while (stack.length) {
    const dir = stack.pop() as string;
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await admin.storage.from(bucket).list(dir, { limit: 1000, offset });
      if (error) throw new Error(`Không liệt kê được storage: ${error.message}`);
      if (!data || data.length === 0) break;
      for (const entry of data) {
        const full = `${dir}/${entry.name}`;
        // Thư mục trong Supabase Storage có id = null
        if (entry.id === null) stack.push(full);
        else files.push(full);
      }
      if (data.length < 1000) break;
    }
  }
  return files;
}

/** Xóa ảnh tham chiếu đã tải lên của người dùng (đặt theo thư mục userId/). */
export async function removeReferenceImages(admin: SupabaseClient, userId: string): Promise<number> {
  const files = await listFilesUnder(admin, REFERENCE_BUCKET, userId);
  for (let i = 0; i < files.length; i += 100) {
    const { error } = await admin.storage.from(REFERENCE_BUCKET).remove(files.slice(i, i + 100));
    if (error) throw new Error(`Không xóa được ảnh tham chiếu: ${error.message}`);
  }
  return files.length;
}

/** Ghi yêu cầu để worker VPS xóa file đầu ra. Ghi đè yêu cầu cũ của cùng người dùng. */
export async function queueOutputPurge(
  admin: SupabaseClient,
  userId: string,
  mode: PurgeMode,
  jobIds: string[],
): Promise<void> {
  const { error } = await admin.from('account_purges').upsert({
    user_id: userId,
    mode,
    job_ids: jobIds,
    requested_at: new Date().toISOString(),
    done_at: null,
  });
  if (error) throw new Error(`Không ghi được yêu cầu xóa file: ${error.message}`);
}
