import { z } from 'zod';
import { calculateVideoCreditCost, VIDEO_DURATIONS } from '../config/pricing';

/**
 * Graph Lookbook (web). Phải khớp với worker VPS: vps/lib/lookbook-types.ts và vps/engine/lookbook-graph.ts.
 * Web chỉ dùng để kiểm tra đầu vào và tính credit. Việc kiểm tra đầy đủ nằm ở VPS.
 */
export const LOOKBOOK_MAX_GENERATIONS = 20;
/** Số look tối đa được dựng thành video trong một lookbook (mỗi look 1 video). */
export const LOOKBOOK_MAX_VIDEO_CLIPS = 6;
const MAX_LOOKS = 12;
/** Khớp REFERENCE_PATH_RE trong lib/validations/api.ts (khai báo lại ở đây để tránh import vòng). */
const REF_PATH_RE = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/;

export const lookNodeTypes = ['char_sheet', 'face_sheet', 'flatlay', 'tryon', 'video', 'lookbook_sheet'] as const;
export const VIDEO_RESOLUTIONS = ['720p'] as const;

const outfitList = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).map((s) => String(s ?? '').trim()).filter((s) => s.length >= 3).slice(0, MAX_LOOKS);

const graphNodeSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,23}$/, 'Id node không hợp lệ'),
  type: z.enum(lookNodeTypes),
  inputs: z.array(z.string().max(24)).max(8),
  params: z.record(z.any()).default({}),
});

const baseGraphSchema = z.object({
  version: z.literal(1),
  nodes: z
    .array(graphNodeSchema)
    .min(1, 'Graph chưa có node nào')
    .max(20, 'Graph có quá nhiều node'),
});

export type LookGraphInput = z.infer<typeof baseGraphSchema>;
type GraphNode = LookGraphInput['nodes'][number];

/** Số look (ảnh tryon) mà một node tryon tạo ra, lấy từ node flat-lay đầu vào hoặc params của chính nó. */
function looksOfTryon(g: LookGraphInput, tryon: GraphNode): number {
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const flat = tryon.inputs.map((id) => byId.get(id)).find((x) => x?.type === 'flatlay');
  const outfits = flat ? outfitList(flat.params.outfits) : outfitList(tryon.params.outfits);
  return outfits.length;
}

export const lookGraphSchema = baseGraphSchema.superRefine((g, ctx) => {
  for (const s of g.nodes.filter((n) => n.type === 'lookbook_sheet')) {
    const src = g.nodes.find((n) => n.id === s.inputs[0]);
    if (s.inputs.length !== 1 || src?.type !== 'tryon') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Node bảng tổng phải nối từ node Lookbook' });
    }
  }
  for (const t of g.nodes.filter((n) => n.type === 'tryon')) {
    const sr = t.params.sceneRef;
    if (sr !== undefined && sr !== null && (typeof sr !== 'string' || !REF_PATH_RE.test(sr))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Đường dẫn ảnh bối cảnh không hợp lệ' });
    }
    const sc = t.params.scene;
    if (sc !== undefined && (typeof sc !== 'string' || sc.length > 200)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Mô tả bối cảnh tối đa 200 ký tự' });
    }
  }
  const videos = g.nodes.filter((n) => n.type === 'video');
  const clipTotal = videos.reduce((sum, v) => {
    const src = g.nodes.find((n) => n.id === v.inputs[0]);
    return src?.type === 'tryon' ? sum + looksOfTryon(g, src) : sum;
  }, 0);
  if (clipTotal > LOOKBOOK_MAX_VIDEO_CLIPS) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Tối đa ${LOOKBOOK_MAX_VIDEO_CLIPS} video mỗi lookbook` });
  }
  for (const v of videos) {
    const src = g.nodes.find((n) => n.id === v.inputs[0]);
    if (v.inputs.length !== 1 || src?.type !== 'tryon') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Node tạo video phải nối từ node Lookbook' });
      continue;
    }
    if (!(VIDEO_DURATIONS as readonly string[]).includes(v.params.duration)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Thời lượng video không hợp lệ' });
    }
    if (!(VIDEO_RESOLUTIONS as readonly string[]).includes(v.params.resolution)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Độ phân giải video không hợp lệ' });
    }
  }
});

/** Số ảnh graph sẽ tạo: bảng nhân vật và bảng mặt là 1 ảnh mỗi node; flat-lay và thử đồ là 1 ảnh mỗi bộ. */
export function countLookGenerations(g: LookGraphInput): number {
  return g.nodes.reduce((sum, n) => {
    if (n.type === 'char_sheet' || n.type === 'face_sheet') return sum + 1;
    if (n.type === 'flatlay') return sum + outfitList(n.params.outfits).length;
    if (n.type === 'tryon') return sum + looksOfTryon(g, n);
    return sum;
  }, 0);
}

/** Số video graph sẽ tạo: mỗi node video dựng một video cho mỗi look đầu vào. */
export function countLookVideos(g: LookGraphInput): number {
  return g.nodes.reduce((sum, n) => {
    if (n.type !== 'video') return sum;
    const src = g.nodes.find((x) => x.id === n.inputs[0]);
    return sum + (src?.type === 'tryon' ? looksOfTryon(g, src) : 0);
  }, 0);
}

/** Chi phí credit của các video trong graph (Wan 2.2, theo bảng giá video). */
export function lookbookVideoCreditCost(g: LookGraphInput): number {
  return g.nodes.reduce((sum, n) => {
    if (n.type !== 'video') return sum;
    const src = g.nodes.find((x) => x.id === n.inputs[0]);
    const looks = src?.type === 'tryon' ? looksOfTryon(g, src) : 0;
    // Video lookbook luôn 720p (Wan 2.2). Giá lấy từ bảng giá video chung.
    return sum + looks * calculateVideoCreditCost(n.params.duration ?? '5s', '720p');
  }, 0);
}

/** Graph mặc định cho form cũ: 1 bảng nhân vật rồi 1 look mỗi bộ đồ. */
export function defaultLookGraph(outfits: string[]): LookGraphInput {
  return {
    version: 1,
    nodes: [
      { id: 'sheet', type: 'char_sheet', inputs: [], params: {} },
      { id: 'look', type: 'tryon', inputs: ['sheet'], params: { outfits: outfitList(outfits) } },
    ],
  };
}
