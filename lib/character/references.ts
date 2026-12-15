/**
 * Tải ảnh tham chiếu lên bucket reference-images và đọc lại ảnh kết quả làm tham chiếu. Chỉ chạy trên trình duyệt.
 * Cùng luồng với trang Tạo ảnh (signed URL do server cấp), tách ra để trang nhân vật dùng lại.
 */
import { createSupabaseStorageClient } from '@/lib/supabase/browser';
import type { Locale } from '@/lib/i18n/config';
import { pick } from '@/lib/i18n/pick';

export async function uploadReferenceFiles(files: File[], locale: Locale): Promise<string[]> {
  if (files.length === 0) return [];
  const v = (vi: string, e: string) => pick(locale, { vi, en: e });
  let prep: Response;
  try {
    prep = await fetch('/api/uploads/reference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: files.map((f) => ({ mime: f.type, size: f.size })) }),
    });
  } catch {
    throw new Error(v('Không kết nối được máy chủ để tải ảnh lên.', 'Could not reach the server to upload images.'));
  }
  const prepData = await prep.json().catch(() => ({}));
  if (!prep.ok) {
    throw new Error(prepData.error?.message || v('Không chuẩn bị được việc tải ảnh lên.', 'Could not prepare the image upload.'));
  }
  const supabase = createSupabaseStorageClient();
  const paths: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const { path, token } = prepData.uploads[i];
    const { error } = await supabase.storage
      .from('reference-images')
      .uploadToSignedUrl(path, token, files[i], { contentType: files[i].type });
    if (error) {
      throw new Error(v(`Tải ảnh "${files[i].name}" thất bại: ${error.message}`, `Failed to upload "${files[i].name}": ${error.message}`));
    }
    paths.push(path);
  }
  return paths;
}
