import { ARTES_CHAT } from '@/config/artes-chat';
import { askArtes } from './gradio';
import { ArtesError } from './errors';
import { ARTES_PERSONA } from './persona';
import { extractArtifacts } from './artifacts';
import { claimJob, finishMessage, getJob, loadHistoryPairs, saveArtifacts } from './repo';

/**
 * Xử lý MỘT tin trợ lý đang chờ: gọi Gradio và ghi kết quả vào Supabase.
 * Được gọi từ background function (production) hoặc trực tiếp (dev).
 * Mọi lỗi đều được ghi vào database; hàm không ném lỗi ra ngoài.
 */
export async function runJob(assistantId: string): Promise<void> {
  const job = await getJob(assistantId);
  if (!job) return; // đã xử lý, đã hủy, hoặc id không hợp lệ
  if (!(await claimJob(assistantId))) return; // worker khác đã nhận

  const t0 = Date.now();
  try {
    const history = await loadHistoryPairs(
      job.userId,
      job.conversationId,
      ARTES_CHAT.maxHistoryTurns,
      ARTES_CHAT.maxHistoryChars,
      job.userSeq,
    );
    const reply = (await askArtes({ message: job.userText, history, system: ARTES_PERSONA.systemPrompt })).trim();
    if (!reply) throw new ArtesError('upstream_error', 'empty_reply', 502);

    await finishMessage(job.userId, assistantId, {
      content: reply,
      status: 'complete',
      latencyMs: Date.now() - t0,
    });
    await saveArtifacts(job.userId, job.conversationId, assistantId, extractArtifacts(reply));
  } catch (err) {
    const code = err instanceof ArtesError ? err.code : 'internal';
    await finishMessage(job.userId, assistantId, { content: '', status: 'error', errorCode: code }).catch(() => {});
    // Chỉ ghi tên và thông báo lỗi kỹ thuật (đã cắt ngắn), không ghi nội dung tin nhắn.
    const detail = err instanceof Error ? `${err.name}: ${err.message}`.slice(0, 300) : String(err).slice(0, 300);
    console.warn('[artes/job]', code, detail);
  }
}
