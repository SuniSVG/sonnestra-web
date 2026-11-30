import { countLookGenerations, defaultLookGraph, LOOKBOOK_MAX_GENERATIONS } from '@/lib/lookbook-graph';
import { createJobSchema } from '@/lib/validations/api';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  billingResolution,
  imageCreditCost,
  imageProviderLabel,
  promptCreditCost,
  promptProviderLabel,
  scriptCreditCost,
  scriptProviderLabel,
  lookbookGraphCreditCost,
  LOOKBOOK_RUN_FEE,
  providerLabel,
  videoCreditCost,
} from '@/config/pricing';
import { debitAndCreateJob, getUserCreditBalance } from '@/lib/db';
import type { VideoJob } from '@/lib/types';
import { classifyJobCreateError, type JobFailure } from './errors';

/**
 * Luồng tạo tác vụ dùng chung cho POST /api/jobs (phiên trình duyệt)
 * và POST /api/v1/jobs (API key). Mọi quy tắc kiểm tra và tính giá nằm ở đây,
 * để hai đường vào không bao giờ lệch nhau.
 */

export const JOB_CREATE_RATE_LIMIT = 5;
export const JOB_CREATE_RATE_WINDOW_MS = 60 * 1000;

/** Tối đa 5 tác vụ / phút / người dùng, dùng chung cho cả web lẫn API. */
export function checkJobCreateRate(userId: string) {
  return checkRateLimit(`job:${userId}`, JOB_CREATE_RATE_LIMIT, JOB_CREATE_RATE_WINDOW_MS);
}

export type CreateJobOutcome =
  | { ok: true; job: VideoJob; creditCost: number; newBalance: number }
  | ({ ok: false } & JobFailure);

function fail(status: number, code: string, message: string): CreateJobOutcome {
  return { ok: false, status, code, message };
}

export async function createJobForUser(userId: string, body: unknown): Promise<CreateJobOutcome> {
  // 1. Kiểm tra dữ liệu đầu vào bằng Zod
  const parseResult = createJobSchema.safeParse(body);
  if (!parseResult.success) {
    const issue = parseResult.error.issues[0]?.message || 'Dữ liệu yêu cầu không hợp lệ';
    return fail(400, 'INVALID_INPUT', issue);
  }

  const { kind, prompt, duration, aspectRatio, resolution, style, pipeline, referenceImages, service, voiceover, promptOptions, imageService, imageSize, imageMode, pikaMode, scriptOptions, lookbook } = parseResult.data;


  if (lookbook && kind !== 'image') {
    return fail(400, 'INVALID_INPUT', 'Lookbook phải dùng kind image.');
  }

  if (kind === 'script' && (referenceImages.length > 0 || voiceover)) {
    return fail(400, 'INVALID_INPUT', 'Kịch bản chỉ nhận văn bản.');
  }

  // Nâng cấp prompt: chỉ nhận văn bản, không ảnh tham chiếu, không giọng đọc
  if (kind === 'prompt') {
    if (referenceImages.length > 0 || voiceover) {
      return fail(400, 'INVALID_INPUT', 'Nâng cấp prompt chỉ nhận văn bản.');
    }
  }

  // Ảnh: chỉ tạo từ chữ, không có ảnh tham chiếu và giọng đọc
  if (kind === 'image') {
    // Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein (Qwen chưa hỗ trợ)
    if (referenceImages.length > 0 && imageService !== 'flux') {
      return fail(400, 'INVALID_INPUT', 'Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein.');
    }
    if (voiceover) {
      return fail(400, 'INVALID_INPUT', 'Ảnh không có giọng đọc.');
    }
  }

  // Số ảnh tối đa: Pika Reference nhận 9 ảnh, các loại khác tối đa 3
  const maxRefs = kind === 'video' && service === 'pika' ? 9 : 3;
  if (referenceImages.length > maxRefs) {
    return fail(400, 'INVALID_INPUT', `Tối đa ${maxRefs} ảnh tham chiếu cho loại này.`);
  }

  // Chế độ Pika (VPS v29): kiểm tra trước để không trừ credit cho job sẽ bị worker từ chối
  if (kind === 'video' && pikaMode !== undefined) {
    if (service !== 'pika') {
      return fail(400, 'INVALID_INPUT', 'Chế độ Pika chỉ dùng với dịch vụ Pika H3 Flex.');
    }
    if (pikaMode === 'text' && referenceImages.length > 0) {
      return fail(400, 'INVALID_INPUT', 'Pika chế độ Text không nhận ảnh. Chọn Khung đầu (1 ảnh) hoặc Tham chiếu (1-9 ảnh).');
    }
    if ((pikaMode === 'first_frame' || pikaMode === 'reference') && referenceImages.length === 0) {
      return fail(400, 'INVALID_INPUT', pikaMode === 'first_frame' ? 'Pika Khung đầu cần 1 ảnh.' : 'Pika Tham chiếu cần ít nhất 1 ảnh.');
    }
  }

  // Chế độ FLUX (VPS v29): Text không nhận ảnh, Reference cần ảnh, Qwen chỉ có Text
  if (kind === 'image' && imageMode !== undefined) {
    if (imageMode === 'text' && referenceImages.length > 0) {
      return fail(400, 'INVALID_INPUT', 'FLUX chế độ Text không nhận ảnh tham chiếu. Chọn Tham chiếu hoặc bỏ ảnh.');
    }
    if (imageMode === 'reference' && referenceImages.length === 0) {
      return fail(400, 'INVALID_INPUT', 'FLUX chế độ Tham chiếu cần ít nhất 1 ảnh.');
    }
    if (imageMode === 'reference' && imageService !== 'flux') {
      return fail(400, 'INVALID_INPUT', 'Qwen-Image chỉ có chế độ Text. Chọn FLUX 3 Klein cho Tham chiếu.');
    }
  }

  // Chỉ chấp nhận ảnh nằm trong thư mục của chính người dùng này
  if (referenceImages.some((p) => !p.startsWith(`${userId}/`))) {
    return fail(400, 'INVALID_INPUT', 'Ảnh tham chiếu không thuộc tài khoản này.');
  }

  // 2. Chi phí tính ở phía server theo dịch vụ. Pika luôn 768p nên được tính như 720p,
  //    người dùng không thể chọn 1080p cho Pika để trả giá cao hơn hoặc thấp hơn thực tế.
  const effectiveResolution = billingResolution(service, resolution);
  const lookbookGraph = lookbook ? (lookbook.graph ?? defaultLookGraph(lookbook.outfits ?? [])) : null;
  const lookbookGenerations = lookbookGraph ? countLookGenerations(lookbookGraph) : 0;
  if (lookbook && lookbookGenerations < 1) {
    return fail(400, 'INVALID_INPUT', 'Lookbook không có ảnh nào để tạo.');
  }
  if (lookbook && lookbookGenerations > LOOKBOOK_MAX_GENERATIONS) {
    return fail(400, 'INVALID_INPUT', `Tối đa ${LOOKBOOK_MAX_GENERATIONS} ảnh mỗi lookbook.`);
  }
  // Lookbook: ảnh (1 token mỗi ảnh) + video của node Tạo video (theo bảng giá video)
  // Video không trừ lúc tạo lookbook: phí dựng phim được trừ khi người dùng bấm "Dựng phim" (/api/lookbooks/[id]/film).
  const lookbookCost = lookbookGraph ? LOOKBOOK_RUN_FEE + lookbookGraphCreditCost(lookbookGenerations) : 0;
  const creditCost = lookbook
    ? lookbookCost
    : kind === 'script'
      ? scriptCreditCost()
      : kind === 'prompt'
        ? promptCreditCost()
        : kind === 'image'
          ? imageCreditCost()
          : videoCreditCost(service, duration, resolution);

  try {
    // 3. Kiểm tra số dư credit trước khi thực hiện
    const currentBalance = await getUserCreditBalance(userId);
    if (currentBalance < creditCost) {
      return fail(
        402,
        'INSUFFICIENT_CREDITS',
        `Số dư credit của bạn không đủ (${currentBalance} / ${creditCost} credit cần). Vui lòng nạp thêm để tiếp tục.`
      );
    }

    // 4. Trừ credit và đưa job vào hàng đợi (status: queued) trong 1 transaction Postgres
    const { job, newBalance } = await debitAndCreateJob(
      userId,
      prompt,
      lookbook
        ? { duration: '5s', aspectRatio: lookbook.aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], imageService: 'flux', lookbook }
        : kind === 'script'
          ? { duration: '5s', aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], scriptOptions: scriptOptions ?? { parts: 3, aspect: aspectRatio, lang: 'vi', secondsPerPart: 10 } }
          : kind === 'prompt'
            ? { duration: '5s', aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], promptOptions: promptOptions ?? { target: 'video', lang: 'en' } }
            : kind === 'image'
              ? { duration: '5s', aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages, imageService, ...(imageSize ? { imageSize } : {}), ...(imageMode && imageService === 'flux' ? { imageMode } : {}) }
              : {
                  duration,
                  aspectRatio,
                  resolution: effectiveResolution,
                  style,
                  pipeline,
                  referenceImages,
                  service,
                  ...(voiceover ? { voiceover } : {}),
                  ...(service === 'pika' && pikaMode ? { pikaMode } : {}),
                },
      creditCost,
      lookbook
        ? imageProviderLabel()
        : kind === 'script'
          ? scriptProviderLabel()
          : kind === 'prompt'
            ? promptProviderLabel()
            : kind === 'image'
              ? (imageService === 'qwen' ? 'qwen-image-2.1' : imageProviderLabel())
              : providerLabel(service),
      kind
    );

    return { ok: true, job, creditCost, newBalance };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi khởi tạo video';
    return { ok: false, ...classifyJobCreateError(message) };
  }
}
