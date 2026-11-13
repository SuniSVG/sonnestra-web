import { countLookGenerations, defaultLookGraph, LOOKBOOK_MAX_GENERATIONS } from '@/lib/lookbook-graph';
import { NextRequest, NextResponse } from 'next/server';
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
import {
  debitAndCreateJob,
  getUserJobs,
  getUserCreditBalance,
} from '@/lib/db';
import { requireServerUser } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    // 1. Xác thực phiên người dùng từ Supabase Server Session (Không tin cậy header client)
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    // 2. Giới hạn tần suất: tối đa 5 tác vụ / phút / người dùng
    const rateCheck = checkRateLimit(`job:${user.id}`, 5, 60 * 1000);
    if (!rateCheck.success) {
      return NextResponse.json(
        {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: `Bạn đang tạo tác vụ quá nhanh. Vui lòng đợi ${Math.ceil(
              rateCheck.resetInMs / 1000
            )} giây.`,
          },
        },
        { status: 429 }
      );
    }

    // 3. Kiểm tra dữ liệu đầu vào bằng Zod
    const body = await req.json();
    const parseResult = createJobSchema.safeParse(body);

    if (!parseResult.success) {
      const issue = parseResult.error.issues[0]?.message || 'Dữ liệu yêu cầu không hợp lệ';
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: issue } },
        { status: 400 }
      );
    }

    const { kind, prompt, duration, aspectRatio, resolution, style, pipeline, referenceImages, service, voiceover, promptOptions, imageService, scriptOptions, lookbook } = parseResult.data;

    if (lookbook && kind !== 'image') {
      return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Lookbook phải dùng kind image.' } }, { status: 400 });
    }

    if (kind === 'script' && (referenceImages.length > 0 || voiceover)) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Kịch bản chỉ nhận văn bản.' } },
        { status: 400 }
      );
    }

    // Nâng cấp prompt: chỉ nhận văn bản, không ảnh tham chiếu, không giọng đọc
    if (kind === 'prompt') {
      if (referenceImages.length > 0 || voiceover) {
        return NextResponse.json(
          { error: { code: 'INVALID_INPUT', message: 'Nâng cấp prompt chỉ nhận văn bản.' } },
          { status: 400 }
        );
      }
    }

    // Ảnh: chỉ tạo từ chữ, không có ảnh tham chiếu và giọng đọc
    if (kind === 'image') {
      // Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein (Qwen chưa hỗ trợ)
      if (referenceImages.length > 0 && imageService !== 'flux') {
        return NextResponse.json(
          { error: { code: 'INVALID_INPUT', message: 'Ảnh tham chiếu chỉ dùng được với FLUX 3 Klein.' } },
          { status: 400 }
        );
      }
      if (voiceover) {
        return NextResponse.json(
          { error: { code: 'INVALID_INPUT', message: 'Ảnh không có giọng đọc.' } },
          { status: 400 }
        );
      }
    }

    // Chỉ chấp nhận ảnh nằm trong thư mục của chính người dùng này
    if (referenceImages.some((p) => !p.startsWith(`${user.id}/`))) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Ảnh tham chiếu không thuộc tài khoản này.' } },
        { status: 400 }
      );
    }

    // 4. Chi phí tính ở phía server theo dịch vụ. Pika luôn 768p nên được tính như 720p,
    //    người dùng không thể chọn 1080p cho Pika để trả giá cao hơn hoặc thấp hơn thực tế.
    const effectiveResolution = billingResolution(service, resolution);
    const lookbookGraph = lookbook ? (lookbook.graph ?? defaultLookGraph(lookbook.outfits ?? [])) : null;
    const lookbookGenerations = lookbookGraph ? countLookGenerations(lookbookGraph) : 0;
    if (lookbook && lookbookGenerations < 1) {
      return NextResponse.json({ error: { code: 'INVALID_INPUT', message: 'Lookbook không có ảnh nào để tạo.' } }, { status: 400 });
    }
    if (lookbook && lookbookGenerations > LOOKBOOK_MAX_GENERATIONS) {
      return NextResponse.json({ error: { code: 'INVALID_INPUT', message: `Tối đa ${LOOKBOOK_MAX_GENERATIONS} ảnh mỗi lookbook.` } }, { status: 400 });
    }
    // Lookbook: ảnh (1 token mỗi ảnh) + video của node Tạo video (theo bảng giá video)
    // Video không trừ lúc tạo lookbook: phí dựng phim được trừ khi người dùng bấm "Dựng phim" (/api/lookbooks/[id]/film).
    const lookbookCost = lookbookGraph ? LOOKBOOK_RUN_FEE + lookbookGraphCreditCost(lookbookGenerations) : 0;
    const creditCost = lookbook ? lookbookCost : kind === 'script' ? scriptCreditCost() : kind === 'prompt' ? promptCreditCost() : kind === 'image' ? imageCreditCost() : videoCreditCost(service, duration, resolution);

    // 5. Kiểm tra số dư credit trước khi thực hiện
    const currentBalance = await getUserCreditBalance(user.id);
    if (currentBalance < creditCost) {
      return NextResponse.json(
        {
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: `Số dư credit của bạn không đủ (${currentBalance} / ${creditCost} credit cần). Vui lòng nạp thêm để tiếp tục.`,
          },
        },
        { status: 402 }
      );
    }

    // 6. Trừ credit và đưa job vào hàng đợi (status: queued) trong 1 transaction Postgres
    const { job, newBalance } = await debitAndCreateJob(
      user.id,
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

    return NextResponse.json({
      success: true,
      job,
      creditCost,
      newBalance,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi khởi tạo video';
    if (message.includes('MAX_CONCURRENT_EXCEEDED')) {
      return NextResponse.json(
        {
          error: {
            code: 'MAX_CONCURRENT_EXCEEDED',
            message: message.replace('MAX_CONCURRENT_EXCEEDED: ', ''),
          },
        },
        { status: 429 }
      );
    }
    if (message.includes('INSUFFICIENT_CREDITS')) {
      return NextResponse.json(
        {
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: 'Số dư credit không đủ để thực hiện tác vụ này. Vui lòng nạp thêm credit.',
          },
        },
        { status: 402 }
      );
    }
    return NextResponse.json(
      { error: { code: 'JOB_CREATION_FAILED', message } },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    // Xác thực phiên người dùng từ Supabase Server Session
    const authResult = await requireServerUser(req);
    if ('response' in authResult) {
      return authResult.response;
    }
    const { user } = authResult;

    const jobs = await getUserJobs(user.id);
    const balance = await getUserCreditBalance(user.id);

    return NextResponse.json({
      success: true,
      balance,
      jobs,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lỗi khi tải danh sách tác vụ';
    // Ghi lỗi thật vào log máy chủ (Netlify > Functions) để tìm nguyên nhân; không trả chi tiết này cho trình duyệt
    console.error('[api/jobs GET] lỗi:', message);
    return NextResponse.json(
      { error: { code: 'FETCH_JOBS_FAILED', message: 'Không tải được danh sách tác vụ. Xem log máy chủ để biết chi tiết.' } },
      { status: 500 }
    );
  }
}
