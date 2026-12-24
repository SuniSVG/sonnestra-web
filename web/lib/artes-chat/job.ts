import { ARTES_CHAT } from '@/config/artes-chat';
import { askArtes } from './gradio';
import { ArtesError } from './errors';
import { ARTES_PERSONA } from './persona';
import { extractArtifacts } from './artifacts';
import { claimJob, finishMessage, getJob, loadHistoryPairs, markFailedIfInflight, saveArtifacts } from './repo';
import { pushTrainEvents } from './train-log';
import { askGeminiChain, geminiKeysFromEnv, type GeminiKeyPool } from './gemini-chat';

/**
 * Xử lý MỘT tin trợ lý đang chờ: gọi Gradio và ghi kết quả vào Supabase.
 * Được gọi từ background function (production) hoặc trực tiếp (dev).
 * Mọi lỗi đều được ghi vào database; hàm không ném lỗi ra ngoài.
 *
 * Nếu người dùng đã dừng hoặc sửa tin trong lúc chờ, kết quả bị bỏ (không ghi đè).
 */
/**
 * Bọc một lượt gọi Gradio để lấy token. VPS truyền runner dùng kho HF chung (withHfKey);
 * web không truyền, nên gọi ẩn danh như trước.
 */
export type TokenRunner = <T>(stage: string, fn: (token: string | undefined) => Promise<T>) => Promise<T>;
const anonymousRunner: TokenRunner = (_stage, fn) => fn(undefined);

export async function runJob(assistantId: string, runWithToken: TokenRunner = anonymousRunner): Promise<void> {
  try {
    await runJobInner(assistantId, runWithToken);
  } catch (err) {
    // Lỗi bất ngờ ngoài các bước đã bọc (đọc job, nhận việc, ghi lại). Không để tin kẹt ở pending.
    const detail = err instanceof Error ? `${err.name}: ${err.message}`.slice(0, 300) : String(err).slice(0, 300);
    console.warn('[artes/job] unexpected', detail);
    const marked = await markFailedIfInflight(assistantId, 'internal').catch((e) => { console.error("[artes/job] cannot mark failed", e instanceof Error ? e.message : e); return false; });
    if (!marked) console.warn("[artes/job] message left in place (not inflight or DB down)");
  }
}

/** Web không có kho provider_keys: khóa đọc từ GEMINI_API_KEY, không ghi nhận gì. */
const webGeminiPool: GeminiKeyPool = {
  keys: async () => geminiKeysFromEnv(process.env.GEMINI_API_KEY),
};

/**
 * Chọn nhà cung cấp theo ARTES_CHAT_PROVIDER. Gemini: chuỗi model bằng GEMINI_API_KEY.
 * Gradio: giữ luồng cũ. Lỗi không phải ArtesError được gói thành upstream_error.
 */
async function askReply(
  userText: string,
  history: Awaited<ReturnType<typeof loadHistoryPairs>>,
  runWithToken: TokenRunner,
): Promise<string> {
  if (ARTES_CHAT.provider === 'gemini') {
    try {
      const out = await askGeminiChain(
        { message: userText, history, system: ARTES_PERSONA.systemPrompt },
        { chain: ARTES_CHAT.geminiChain, pool: webGeminiPool, timeoutMs: ARTES_CHAT.timeoutMs, log: (m) => console.log(m) },
      );
      return out.text;
    } catch (err) {
      if (err instanceof ArtesError) throw err;
      throw new ArtesError('upstream_error', err instanceof Error ? err.message.slice(0, 200) : 'gemini', 502);
    }
  }
  return runWithToken('Artes Gemma', (token) =>
    askArtes({ message: userText, history, system: ARTES_PERSONA.systemPrompt }, token),
  );
}

async function runJobInner(assistantId: string, runWithToken: TokenRunner): Promise<void> {
  const job = await getJob(assistantId);
  if (!job) return; // đã xử lý, đã hủy, hoặc id không hợp lệ
  if (!(await claimJob(assistantId))) return; // worker khác đã nhận

  const t0 = Date.now();
  let status: 'complete' | 'error' = 'complete';
  let errorCode: string | null = null;
  let content = '';
  let latencyMs = 0;

  try {
    const history = await loadHistoryPairs(
      job.userId,
      job.conversationId,
      ARTES_CHAT.maxHistoryTurns,
      ARTES_CHAT.maxHistoryChars,
      job.userSeq,
    );
    const reply = (await askReply(job.userText, history, runWithToken)).trim();
    if (!reply) throw new ArtesError('upstream_error', 'empty_reply', 502);

    latencyMs = Date.now() - t0;
    const saved = await finishMessage(job.userId, assistantId, { content: reply, status: 'complete', latencyMs });
    if (!saved) return; // đã dừng hoặc đã sửa tin: bỏ kết quả, không làm gì thêm
    content = reply;
    // Artifact là việc phụ: lỗi ở đây không được đánh dấu tin là lỗi (tin đã complete).
    try {
      await saveArtifacts(job.userId, job.conversationId, assistantId, extractArtifacts(reply));
    } catch (artErr) {
      const d = artErr instanceof Error ? `${artErr.name}: ${artErr.message}` : String(artErr);
      console.warn('[artes/job] artifacts', d.slice(0, 300));
    }
  } catch (err) {
    status = 'error';
    errorCode = err instanceof ArtesError ? err.code : 'internal';
    latencyMs = Date.now() - t0;
    const saved = await finishMessage(job.userId, assistantId, {
      content: '',
      status: 'error',
      errorCode,
      latencyMs,
    }).catch(() => false);
    // Chỉ ghi tên và thông báo lỗi kỹ thuật (đã cắt ngắn), không ghi nội dung tin nhắn.
    const detail = err instanceof Error ? `${err.name}: ${err.message}`.slice(0, 300) : String(err).slice(0, 300);
    console.warn('[artes/job]', errorCode, detail);
    if (!saved) return;
  }

  await pushTrainEvents([
    {
      kind: 'message',
      id: assistantId,
      conversationId: job.conversationId,
      userId: job.userId,
      seq: job.assistantSeq,
      role: 'assistant',
      content,
      status,
      parentId: job.userMessageId,
      replacesId: null,
      errorCode,
      latencyMs,
      createdAt: new Date().toISOString(),
    },
  ]);
}
