import { countLookGenerations, defaultLookGraph, LOOKBOOK_MAX_GENERATIONS } from '@/lib/lookbook-graph';
import { createJobSchema } from '@/lib/validations/api';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  billingResolution,
  imageCreditCostFor,
  imageProviderLabel,
  scriptCreditCost,
  scriptProviderLabel,
  lookbookGraphCreditCost,
  LOOKBOOK_RUN_FEE,
  providerLabel,
  videoCreditCost,
  minimalAdsCreditCost,
  minimalAdsProviderLabel,
  musicCreditCost,
  musicProviderLabel,
  voiceCreditCost,
  voiceProviderLabel,
  pixelCreditCost,
  pixelProviderLabel,
  videoTranslateCreditCost,
  videoTranslateProviderLabel,
} from '@/config/pricing';
import { debitAndCreateJob, getUserCreditBalance, getJobById } from '@/lib/db';
import { planCommaSplit, estimateCost } from '@/lib/affiliate/plan';
import type { VideoJob } from '@/lib/types';
import { classifyJobCreateError, type JobFailure } from './errors';
import { maxReferenceImages } from '@/lib/reference-limits';
import { detectSourcePlatform, sourceCreditCost, SOURCE_MAX_ACTIVE_PER_USER, SOURCE_MAX_PER_DAY, type SourcePlatform } from '@/lib/sources/policy';
import { getSupabaseAdmin } from '@/lib/supabase/server';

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

export interface CreateJobContext {
  /** Tài khoản có quyền admin. Chỉ admin được tạo job dịch phụ đề video. */
  isAdmin?: boolean;
}

export async function createJobForUser(userId: string, body: unknown, ctx: CreateJobContext = {}): Promise<CreateJobOutcome> {
  // 1. Kiểm tra dữ liệu đầu vào bằng Zod
  const parseResult = createJobSchema.safeParse(body);
  if (!parseResult.success) {
    const issue = parseResult.error.issues[0]?.message || 'Dữ liệu yêu cầu không hợp lệ';
    return fail(400, 'INVALID_INPUT', issue);
  }

  const { kind, prompt, duration, aspectRatio, resolution, style, pipeline, referenceImages, service, voiceover, imageService, imageSize, keyframeService, scriptOptions, lookbook, actionMode, minimalAds, music, translate, affiliate, voice, pixel, source } = parseResult.data;

  // Affiliate: chia đoạn theo đúng quy tắc của VPS. Giá tính theo số giây sau khi chia (có thể bị rút ngắn).
  const affPlan = kind === 'affiliate_ads' && affiliate ? planCommaSplit(affiliate.script, affiliate.durationSec) : null;

  // Mô tả video phải có ít nhất 10 ký tự, trừ job dịch phụ đề video (không dùng mô tả).
  // Pixel tải ảnh lên hoặc xử lý lại không cần mô tả. Chỉ chế độ vẽ mới bắt buộc mô tả.
  const pixelNeedsPrompt = kind === 'pixel' && pixel?.mode === 'generate';
  if (kind !== 'video_translate' && kind !== 'voice' && kind !== 'source' && (kind !== 'pixel' || pixelNeedsPrompt) && prompt.length < 10) {
    return fail(400, 'INVALID_INPUT', 'Ý tưởng mô tả video phải có ít nhất 10 ký tự');
  }

  // Dịch phụ đề video: chỉ admin, chỉ nhận đường dẫn video trên VPS, không nhận ảnh hay giọng đọc.
  if (kind === 'video_translate') {
    if (!ctx.isAdmin) return fail(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được tạo job dịch phụ đề video.');
    if (!translate) return fail(400, 'INVALID_INPUT', 'Thiếu đường dẫn video cần dịch.');
    if (referenceImages.length > 0 || voiceover) {
      return fail(400, 'INVALID_INPUT', 'Dịch phụ đề video không nhận ảnh hay giọng đọc.');
    }
  }


  if (lookbook && kind !== 'image') {
    return fail(400, 'INVALID_INPUT', 'Lookbook phải dùng kind image.');
  }

  if (kind === 'script' && (referenceImages.length > 0 || voiceover)) {
    return fail(400, 'INVALID_INPUT', 'Kịch bản chỉ nhận văn bản.');
  }

  // Tải nguồn: nền tảng suy ra từ URL ở máy chủ, không tin giá trị từ trình duyệt.
  let sourcePlatform: SourcePlatform | null = null;
  if (kind === 'source') {
    if (!source) return fail(400, 'INVALID_INPUT', 'Thiếu thông tin nguồn cần tải.');
    sourcePlatform = detectSourcePlatform(source.url);
    if (!sourcePlatform) {
      return fail(400, 'INVALID_INPUT', 'Đường dẫn không hợp lệ. Chỉ nhận liên kết https từ YouTube, Bilibili, TikTok hoặc Douyin.');
    }
    if (referenceImages.length > 0 || voiceover) {
      return fail(400, 'INVALID_INPUT', 'Tải nguồn không nhận ảnh hay giọng đọc.');
    }
    // Miễn phí nên cần giới hạn để hàng chờ chung công bằng: số việc đang chờ/chạy và số lượt trong 24 giờ.
    const sb = getSupabaseAdmin();
    const { count: active } = await sb
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('kind', 'source')
      .in('status', ['queued', 'running']);
    if ((active ?? 0) >= SOURCE_MAX_ACTIVE_PER_USER) {
      return fail(429, 'RATE_LIMIT_EXCEEDED', `Bạn đang có ${SOURCE_MAX_ACTIVE_PER_USER} tác vụ tải nguồn chưa xong. Chờ chúng hoàn tất rồi gửi thêm.`);
    }
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: daily } = await sb
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('kind', 'source')
      .gte('created_at', since);
    if ((daily ?? 0) >= SOURCE_MAX_PER_DAY) {
      return fail(429, 'RATE_LIMIT_EXCEEDED', `Bạn đã dùng hết ${SOURCE_MAX_PER_DAY} lượt tải nguồn trong 24 giờ. Thử lại sau.`);
    }
  }

  // Pixel hóa: kiểm tra theo chế độ. Khung gốc của job nguồn phải thuộc tài khoản này và đã hoàn tất.
  let pixelSourcePrompt: string | null = null;
  if (kind === 'pixel') {
    if (!pixel) return fail(400, 'INVALID_INPUT', 'Thiếu tuỳ chọn pixel.');
    if (pixel.mode === 'generate' && prompt.trim().length < 10) {
      return fail(400, 'INVALID_INPUT', 'Mô tả nhân vật phải có ít nhất 10 ký tự.');
    }
    if (pixel.mode === 'upload') {
      if (referenceImages.length !== 1) return fail(400, 'INVALID_INPUT', 'Tải ảnh lên cần đúng một ảnh.');
    }
    if (pixel.mode === 'reprocess') {
      if (!pixel.sourceJobId) return fail(400, 'INVALID_INPUT', 'Thiếu job nguồn để xử lý lại.');
      if (referenceImages.length > 0) return fail(400, 'INVALID_INPUT', 'Xử lý lại không nhận ảnh mới.');
      const src = await getJobById(pixel.sourceJobId);
      if (!src || src.user_id !== userId || src.kind !== 'pixel' || src.status !== 'done') {
        return fail(404, 'NOT_FOUND', 'Không tìm thấy job pixel đã hoàn tất để xử lý lại.');
      }
      pixelSourcePrompt = src.prompt;
    }
    if (pixel.mode !== 'generate' && pixel.layout !== 'single') {
      return fail(400, 'INVALID_INPUT', 'Tải ảnh lên và xử lý lại chỉ dùng bố cục một khung.');
    }
    if (pixel.mode === 'generate' && pixel.layout === 'animation' && !pixel.frames) {
      return fail(400, 'INVALID_INPUT', 'Hoạt ảnh cần số khung (1 đến 8).');
    }
  }

  // Giọng đọc VieNeu: nội dung nằm trong voice. Không nhận ảnh tham chiếu hay giọng đọc kiểu video.
  if (kind === 'voice') {
    if (!voice) return fail(400, 'INVALID_INPUT', 'Thiếu nội dung giọng đọc.');
    if (referenceImages.length > 0 || voiceover) {
      return fail(400, 'INVALID_INPUT', 'Giọng đọc không nhận ảnh hay voiceover.');
    }
  }

  // Tạo nhạc: nội dung nằm trong music. Không nhận ảnh tham chiếu hay giọng đọc.
  if (kind === 'music') {
    if (!music) return fail(400, 'INVALID_INPUT', 'Thiếu nội dung bài nhạc.');
    if (referenceImages.length > 0 || voiceover) {
      return fail(400, 'INVALID_INPUT', 'Âm nhạc không nhận ảnh hay giọng đọc.');
    }
  }

  // Minimal Ads: ảnh và câu đọc nằm trong minimalAds. Không dùng referenceImages hay voiceover riêng.
  if (kind === 'minimal_ads') {
    if (!minimalAds) return fail(400, 'INVALID_INPUT', 'Thiếu nội dung Minimal Ads.');
    if (referenceImages.length > 0 || voiceover) {
      return fail(400, 'INVALID_INPUT', 'Minimal Ads nhận ảnh và lời đọc trong minimalAds, không dùng referenceImages hay voiceover.');
    }
    if (minimalAds.images.some((p) => !p.startsWith(`${userId}/`))) {
      return fail(400, 'INVALID_INPUT', 'Ảnh sản phẩm không thuộc tài khoản này.');
    }
    if (minimalAds.logo && !minimalAds.logo.startsWith(`${userId}/`)) {
      return fail(400, 'INVALID_INPUT', 'Logo không thuộc tài khoản này.');
    }
  }

  // Affiliate Ads: ảnh người mẫu và kịch bản nằm trong affiliate. Không dùng referenceImages hay voiceover riêng.
  if (kind === 'affiliate_ads') {
    if (!affiliate) return fail(400, 'INVALID_INPUT', 'Thiếu nội dung Affiliate Ads.');
    if (referenceImages.length > 0 || voiceover) {
      return fail(400, 'INVALID_INPUT', 'Affiliate Ads nhận ảnh và kịch bản trong affiliate, không dùng referenceImages hay voiceover.');
    }
    if (!affiliate.image.startsWith(`${userId}/`)) {
      return fail(400, 'INVALID_INPUT', 'Ảnh người mẫu không thuộc tài khoản này.');
    }
    if (!affPlan?.ok) {
      return fail(400, 'INVALID_INPUT', affPlan?.warnings.join(' ') || 'Kịch bản không chia được đoạn.');
    }
  }

  // Ảnh: chỉ tạo từ chữ, không có ảnh tham chiếu và giọng đọc
  if (kind === 'image') {
    // Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein (Qwen chưa hỗ trợ)
    if (referenceImages.length > 0 && imageService === 'qwen') {
      return fail(400, 'INVALID_INPUT', 'Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein hoặc MiniMax H3.');
    }
    if (voiceover) {
      return fail(400, 'INVALID_INPUT', 'Ảnh không có giọng đọc.');
    }
  }

  // Số ảnh tham chiếu theo dịch vụ (Pika 9, Wan/LTX 8, FLUX ảnh 3, MiniMax ảnh 8)
  const maxRefs = maxReferenceImages({ kind, service, imageService: kind === 'pixel' ? (pixel?.imageService ?? 'flux') : imageService, keyframeService });
  if (referenceImages.length > maxRefs) {
    return fail(400, 'INVALID_INPUT', `Lựa chọn này nhận tối đa ${maxRefs} ảnh tham chiếu.`);
  }

  // Chỉ chấp nhận ảnh nằm trong thư mục của chính người dùng này
  if (referenceImages.some((p) => !p.startsWith(`${userId}/`))) {
    return fail(400, 'INVALID_INPUT', 'Ảnh tham chiếu không thuộc tài khoản này.');
  }

  // Nội dung lưu trong cột prompt: mô tả (generate), tên mặc định (upload), hoặc mô tả của job nguồn (reprocess).
  const jobPrompt =
    kind === 'voice' && voice
      ? voice.text
      : kind === 'source'
        ? source?.url ?? prompt
      : kind === 'pixel'
        ? (pixel?.mode === 'upload' ? (prompt.trim() || 'Ảnh tải lên') : pixel?.mode === 'reprocess' ? (pixelSourcePrompt ?? 'Pixel') : prompt)
        : prompt;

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
  const baseCreditCost = lookbook
    ? lookbookCost
    : kind === 'affiliate_ads'
      ? (affPlan?.ok ? estimateCost(affPlan.seconds) : 0)
    : kind === 'minimal_ads'
      ? minimalAdsCreditCost()
    : kind === 'video_translate'
      ? videoTranslateCreditCost()
    : kind === 'script'
      ? scriptCreditCost()
        : kind === 'music'
          ? musicCreditCost(music?.duration ?? 60)
        : kind === 'source' && source
      ? sourceCreditCost(source.quality)
    : kind === 'pixel' && pixel
      ? pixelCreditCost({ mode: pixel.mode, layout: pixel.layout, frames: pixel.frames, imageService: pixel.imageService })
    : kind === 'voice'
          ? voiceCreditCost(voice?.text.length ?? 0)
        : kind === 'image'
          ? imageCreditCostFor(imageService)
          : videoCreditCost(service, duration, resolution);
  const creditCost = baseCreditCost;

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
      jobPrompt,
      lookbook
        ? { duration: '5s', aspectRatio: lookbook.aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], imageService: 'flux', lookbook }
        : kind === 'affiliate_ads' && affiliate
          ? { duration: '5s', aspectRatio: affiliate.aspect, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], affiliate: { script: affiliate.script, durationSec: affiliate.durationSec, aspect: affiliate.aspect, image: affiliate.image } }
        : kind === 'minimal_ads'
          ? { duration: '5s', aspectRatio: minimalAds?.aspectRatio ?? aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], ...(minimalAds ? { minimalAds } : {}) }
        : kind === 'video_translate'
          ? { duration: '5s', aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], translate }
        : kind === 'script'
          ? { duration: '5s', aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], scriptOptions: scriptOptions ?? { parts: 3, aspect: aspectRatio, lang: 'vi', secondsPerPart: 10 } }
            : kind === 'music'
              ? { duration: '5s', aspectRatio: '16:9', resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], music }
            : kind === 'source' && source
              ? { duration: '5s', aspectRatio: '16:9', resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], source: { url: source.url, quality: source.quality } }
            : kind === 'pixel' && pixel
              ? { duration: '5s', aspectRatio: '1:1', resolution: '720p', style, pipeline: 'text_to_video', referenceImages, pixel }
            : kind === 'voice'
              ? { duration: '5s', aspectRatio: '16:9', resolution: '720p', style, pipeline: 'text_to_video', referenceImages: [], voice }
            : kind === 'image'
              ? { duration: '5s', aspectRatio, resolution: '720p', style, pipeline: 'text_to_video', referenceImages, imageService, ...(imageSize ? { imageSize } : {}) }
              : {
                  duration,
                  aspectRatio,
                  resolution: effectiveResolution,
                  style,
                  pipeline,
                  referenceImages,
                  service,
                  // Model khung đầu khi có ảnh tham chiếu (worker mặc định MiniMax nếu không có)
                  ...(keyframeService && referenceImages.length > 0 ? { keyframeService } : {}),
                  ...(voiceover ? { voiceover } : {}),
                  // Chế độ hành động: worker sẽ tạo thêm bản x1.25. Không tính thêm credit.
                  ...(actionMode ? { actionMode: true } : {}),
                },
      creditCost,
      lookbook
        ? imageProviderLabel()
        : kind === 'affiliate_ads'
          ? 'pika-h3-flex'
        : kind === 'minimal_ads'
          ? minimalAdsProviderLabel()
        : kind === 'video_translate'
          ? videoTranslateProviderLabel()
        : kind === 'script'
          ? scriptProviderLabel()
            : kind === 'music'
              ? musicProviderLabel()
            : kind === 'source'
              ? `yt-dlp-${sourcePlatform ?? 'unknown'}`
            : kind === 'pixel'
              ? pixelProviderLabel(pixel?.imageService)
            : kind === 'voice'
              ? voiceProviderLabel()
            : kind === 'image'
              ? (imageService === 'qwen' ? 'qwen-image-2.1' : imageService === 'minimax' ? 'minimax-h3-image' : imageProviderLabel())
              : providerLabel(service),
      kind
    );

    return { ok: true, job, creditCost, newBalance };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi khởi tạo video';
    return { ok: false, ...classifyJobCreateError(message) };
  }
}
