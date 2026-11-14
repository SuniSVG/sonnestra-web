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

/**
 * Logic tạo job dùng chung cho API nội bộ (POST /api/jobs, cookie phiên)
 * và API riêng (POST /api/v1/jobs, API key). Mọi quy tắc giá, giới hạn và
 * kiểm tra đầu vào chỉ nằm ở đây.
 *
 * Hàm không xác thực người dùng: người gọi phải xác thực trước và truyền userId vào.
 */

export interface CreateJobOutput {
  status: number;
  body: Record<string, unknown>;
}

const out = (body: Record<string, unknown>, status = 200): CreateJobOutput => ({ status, body });

export async function createJobForUser(userId: string, body: unknown): Promise<CreateJobOutput> {
  try {

    // 2. Giới hạn tần suất: tối đa 5 tác vụ / phút / người dùng
    const rateCheck = checkRateLimit(`job:${userId}`, 5, 60 * 1000);
    if (!rateCheck.success) {
      return out(
        {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: `Bạn đang tạo tác vụ quá nhanh. Vui lòng đợi ${Math.ceil(
              rateCheck.resetInMs / 1000
            )} giây.`,
          },
        }, 429);
    }

    // 3. Kiểm tra dữ liệu đầu vào bằng Zod
    const parseResult = createJobSchema.safeParse(body);

    if (!parseResult.success) {
      const issue = parseResult.error.issues[0]?.message || 'Dữ liệu yêu cầu không hợp lệ';
      return out(
        { error: { code: 'INVALID_INPUT', message: issue } }, 400);
    }

    const { kind, prompt, duration, aspectRatio, resolution, style, pipeline, referenceImages, service, voiceover, promptOptions, imageService, scriptOptions, lookbook } = parseResult.data;

    if (lookbook && kind !== 'image') {
      return out({ error: { code: 'INVALID_INPUT', message: 'Lookbook phải dùng kind image.' } }, 400);
    }

    if (kind === 'script' && (referenceImages.length > 0 || voiceover)) {
      return out(
        { error: { code: 'INVALID_INPUT', message: 'Kịch bản chỉ nhận văn bản.' } }, 400);
    }

    // Nâng cấp prompt: chỉ nhận văn bản, không ảnh tham chiếu, không giọng đọc
    if (kind === 'prompt') {
      if (referenceImages.length > 0 || voiceover) {
        return out(
          { error: { code: 'INVALID_INPUT', message: 'Nâng cấp prompt chỉ nhận văn bản.' } }, 400);
      }
    }

    // Ảnh: chỉ tạo từ chữ, không có ảnh tham chiếu và giọng đọc
    if (kind === 'image') {
      // Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein (Qwen chưa hỗ trợ)
      if (referenceImages.length > 0 && imageService !== 'flux') {
        return out(
          { error: { code: 'INVALID_INPUT', message: 'Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein.' } }, 400);
      }
      if (voiceover) {
        return out(
          { error: { code: 'INVALID_INPUT', message: 'Ảnh không có giọng đọc.' } }, 400);
      }
    }

    // Chỉ chấp nhận ảnh nằm trong thư mục của chính người dùng này
    if (referenceImages.some((p) => !p.startsWith(`${userId}/`))) {
      return out(
        { error: { code: 'INVALID_INPUT', message: 'Ảnh tham chiếu không thuộc tài khoản này.' } }, 400);
    }

    // 4. Chi phí tính ở phía server theo dịch vụ. Pika luôn 768p nên được tính như 720p,
    //    người dùng không thể chọn 1080p cho Pika để trả giá cao hơn hoặc thấp hơn thực tế.
    const effectiveResolution = billingResolution(service, resolution);
    const lookbookGraph = lookbook ? (lookbook.graph ?? defaultLookGraph(lookbook.outfits ?? [])) : null;
    const lookbookGenerations = lookbookGraph ? countLookGenerations(lookbookGraph) : 0;
    if (lookbook && lookbookGenerations < 1) {
      return out({ error: { code: 'INVALID_INPUT', message: 'Lookbook không có ảnh nào để tạo.' } }, 400);
    }
    if (lookbook && lookbookGenerations > LOOKBOOK_MAX_GENERATIONS) {
      return out({ error: { code: 'INVALID_INPUT', message: `Tối đa ${LOOKBOOK_MAX_GENERATIONS} ảnh mỗi lookbook.` } }, 400);
    }
    // Lookbook: ảnh (1 token mỗi ảnh) + video của node Tạo video (theo bảng giá video)
    // Video không trừ lúc tạo lookbook: phí dựng phim được trừ khi người dùng bấm "Dựng phim" (/api/lookbooks/[id]/film).
    const lookbookCost = lookbookGraph ? LOOKBOOK_RUN_FEE + lookbookGraphCreditCost(lookbookGenerations) : 0;
    const creditCost = lookbook ? lookbookCost : kind === 'script' ? scriptCreditCost() : kind === 'prompt' ? promptCreditCost() : kind === 'image' ? imageCreditCost() : videoCreditCost(service, duration, resolution);

    // 5. Kiểm tra số dư credit trước khi thực hiện
    const currentBalance = await getUserCreditBalance(userId);
    if (currentBalance < creditCost) {
      return out(
        {
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: `Số dư credit của bạn không đủ (${currentBalance} / ${creditCost} credit cần). Vui lòng nạp thêm để tiếp tục.`,
          },
        }, 402);
    }

    // 6. Trừ credit và đưa job vào hàng đợi (status: queued) trong 1 transaction Postgres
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
        ? { duration: '5s', aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages, imageService }
        : {
            duration,
            aspectRatio,
            resolution: effectiveResolution,
            style,
            pipeline,
            referenceImages,
            service,
            ...(voiceover ? { voiceover } : {}),
          },
      creditCost,
      lookbook ? imageProviderLabel() : kind === 'script' ? scriptProviderLabel() : kind === 'prompt' ? promptProviderLabel() : kind === 'image' ? (imageService === 'qwen' ? 'qwen-image-2.1' : imageProviderLabel()) : providerLabel(service),
      kind
    );

    return out({
      success: true,
      job,
      creditCost,
      newBalance,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi khởi tạo video';
    if (message.includes('MAX_CONCURRENT_EXCEEDED')) {
      return out(
        {
          error: {
            code: 'MAX_CONCURRENT_EXCEEDED',
            message: message.replace('MAX_CONCURRENT_EXCEEDED: ', ''),
          },
        }, 429);
    }
    if (message.includes('INSUFFICIENT_CREDITS')) {
      return out(
        {
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: 'Số dư credit không đủ để thực hiện tác vụ này. Vui lòng nạp thêm credit.',
          },
        }, 402);
    }
    return out(
      { error: { code: 'JOB_CREATION_FAILED', message } }, 500);
  }
}
