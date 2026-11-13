import { z } from 'zod';

/**
 * Graph Lookbook (web). Phải khớp với worker VPS: vps/lib/lookbook-types.ts và vps/engine/lookbook-graph.ts.
 * Web chỉ dùng để kiểm tra đầu vào và tính credit. Việc kiểm tra đầy đủ nằm ở VPS.
 */
export const LOOKBOOK_MAX_GENERATIONS = 20;
const MAX_LOOKS = 12;

export const lookNodeTypes = ['char_sheet', 'face_sheet', 'flatlay', 'tryon'] as const;

export const lookGraphSchema = z.object({
  version: z.literal(1),
  nodes: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,23}$/, 'Id node không hợp lệ'),
        type: z.enum(lookNodeTypes),
        inputs: z.array(z.string().max(24)).max(8),
        params: z.record(z.any()).default({}),
      }),
    )
    .min(1, 'Graph chưa có node nào')
    .max(20, 'Graph có quá nhiều node'),
});

export type LookGraphInput = z.infer<typeof lookGraphSchema>;

const outfitList = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).map((s) => String(s ?? '').trim()).filter((s) => s.length >= 3).slice(0, MAX_LOOKS);

/** Số ảnh graph sẽ tạo: bảng nhân vật và bảng mặt là 1 ảnh mỗi node; flat-lay và thử đồ là 1 ảnh mỗi bộ. */
export function countLookGenerations(g: LookGraphInput): number {
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  return g.nodes.reduce((sum, n) => {
    if (n.type === 'char_sheet' || n.type === 'face_sheet') return sum + 1;
    if (n.type === 'flatlay') return sum + outfitList(n.params.outfits).length;
    if (n.type === 'tryon') {
      const flat = n.inputs.map((id) => byId.get(id)).find((x) => x?.type === 'flatlay');
      const outfits = flat ? outfitList(flat.params.outfits) : outfitList(n.params.outfits);
      return sum + outfits.length;
    }
    return sum;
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
