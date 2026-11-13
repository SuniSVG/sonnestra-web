/**
 * Tiến độ và tóm tắt kết quả lookbook (web). Hàm thuần, không gọi mạng, có test.
 * Khớp với manifest do worker VPS ghi (engine/lookbook-graph.ts: ManifestItem).
 */

export interface ProgressItem {
  kind?: string | null;
  url?: string | null;
  error?: string | null;
  skipped?: boolean;
}

export interface ItemSummary {
  /** Mục tạo thành công (có file). */
  ok: number;
  /** Mục lỗi thật (không phải bỏ qua). */
  failed: number;
  /** Mục bị bỏ qua vì node nguồn lỗi. */
  skipped: number;
  /** Mục đã có kết quả, thành công hay không. */
  settled: number;
  /** Số ảnh (không tính video, bảng tổng) tạo thành công. */
  imagesOk: number;
  /** Số ảnh không ra (lỗi hoặc bị bỏ qua). Đây là phần token được hoàn khi quyết toán. */
  imagesUnfinished: number;
}

const isVideo = (i: ProgressItem) => i.kind === 'video';
const isGrid = (i: ProgressItem) => i.kind === 'grid';

export function summarizeItems(items: ProgressItem[]): ItemSummary {
  let ok = 0, failed = 0, skipped = 0, imagesOk = 0, imagesUnfinished = 0;
  for (const it of items) {
    if (it.url) {
      ok++;
      if (!isVideo(it) && !isGrid(it)) imagesOk++;
    } else if (it.skipped) {
      skipped++;
      if (!isVideo(it) && !isGrid(it)) imagesUnfinished++;
    } else if (it.error) {
      failed++;
      if (!isVideo(it) && !isGrid(it)) imagesUnfinished++;
    }
  }
  return { ok, failed, skipped, settled: ok + failed + skipped, imagesOk, imagesUnfinished };
}

/**
 * Số mục dự kiến để vẽ thanh tiến độ.
 * - Bảng tổng (ghép bằng ffmpeg) cũng là một mục trong kết quả nhưng không nằm trong số ảnh tính token.
 * - Video chỉ do worker tạo khi LOOKBOOK_VIDEO_ENGINE=wan; mặc định video do n8n dựng sau, nên
 *   worker không tạo mục video. Chỉ tính video vào số dự kiến khi đã thấy mục video trong kết quả.
 */
export function expectedItemCount(opts: { generations: number; sheets: number; videoClips: number; items: ProgressItem[] }): number {
  const sawVideo = opts.items.some(isVideo);
  return opts.generations + opts.sheets + (sawVideo ? opts.videoClips : 0);
}

/** Phần trăm tiến độ, 0 đến 100. Khi đã xong luôn 100 để thanh không dừng giữa chừng. */
export function progressPercent(opts: { settled: number; expected: number; finished: boolean }): number {
  if (opts.finished) return 100;
  if (opts.expected <= 0) return 8;
  return Math.min(98, Math.max(4, Math.round((opts.settled / opts.expected) * 100)));
}

export type RunPhase = 'idle' | 'uploading' | 'queued' | 'running' | 'done' | 'failed';

/**
 * Thông báo cho người dùng khi job đang chờ hoặc chạy lại sau khi hết quota Hugging Face.
 * Worker đưa job về hàng đợi (status 'queued' kèm error) và giữ lại ảnh đã tạo trong cache,
 * nên đây là tình huống bình thường, không phải lỗi.
 */
export function waitingNotice(opts: { status: RunPhase; requeued: boolean; attempts: number }): string | null {
  if (!opts.requeued) return null;
  if (opts.status === 'queued') {
    return 'Hệ thống tạm hết lượt GPU. Lookbook tự chạy tiếp khi có lượt, bạn có thể đóng trang. Ảnh đã tạo xong được giữ lại, không tạo lại và không tốn thêm token.';
  }
  if (opts.status === 'running') {
    return `Đang chạy tiếp (lần ${Math.max(2, opts.attempts)}). Phần đã tạo xong được dùng lại.`;
  }
  return null;
}

/** Dòng tóm tắt khi job kết thúc. Trả về null nếu chưa có gì để tóm tắt. */
export function finishSummary(s: ItemSummary): string | null {
  const total = s.ok + s.failed + s.skipped;
  if (total === 0) return null;
  if (s.failed === 0 && s.skipped === 0) return `Hoàn tất: ${s.ok}/${total} mục thành công.`;
  const parts = [`Hoàn tất ${s.ok}/${total} mục`];
  if (s.failed) parts.push(`${s.failed} mục lỗi`);
  if (s.skipped) parts.push(`${s.skipped} mục bị bỏ qua`);
  const refund = s.imagesUnfinished > 0 ? ' Ảnh không ra được hoàn token khi quyết toán.' : '';
  return `${parts.join(', ')}.${refund}`;
}

/* ───────── Bảng kết quả trên canvas ───────── */

export type BoardKind = 'base' | 'flat' | 'look' | 'grid' | 'video';

export interface BoardGroup<T extends ProgressItem> {
  key: BoardKind;
  title: string;
  items: T[];
}

const BOARD_OF: Record<string, BoardKind> = { sheet: 'base', face: 'base', flat: 'flat', look: 'look', grid: 'grid', video: 'video' };
const BOARD_TITLE: Record<BoardKind, string> = {
  base: 'Nhân vật',
  flat: 'Flat-lay',
  look: 'Look',
  grid: 'Bảng tổng',
  video: 'Video',
};
const BOARD_ORDER: BoardKind[] = ['base', 'flat', 'look', 'grid', 'video'];

/** Gom kết quả thành các bảng theo loại, giữ thứ tự tạo trong từng bảng. Bảng rỗng bị bỏ. */
export function groupResults<T extends ProgressItem>(items: T[]): Array<BoardGroup<T>> {
  const by = new Map<BoardKind, T[]>();
  for (const it of items) {
    const key = BOARD_OF[it.kind ?? 'look'] ?? 'look';
    by.set(key, [...(by.get(key) ?? []), it]);
  }
  return BOARD_ORDER.filter((k) => by.has(k)).map((k) => ({ key: k, title: BOARD_TITLE[k], items: by.get(k)! }));
}

export const BOARD_W = 330;
export const BOARD_COLS = 3;
const BOARD_PAD = 10;
const BOARD_GAP = 6;
const BOARD_HEAD = 34;
export const BOARD_SPACING = 36;

/** Chiều cao một bảng: đầu bảng + các hàng ảnh tỉ lệ 3:4. Phải khớp với giao diện ResultBoard. */
export function boardHeight(count: number): number {
  const rows = Math.max(1, Math.ceil(count / BOARD_COLS));
  const thumbW = (BOARD_W - BOARD_PAD * 2 - BOARD_GAP * (BOARD_COLS - 1)) / BOARD_COLS;
  const thumbH = Math.round((thumbW * 4) / 3);
  return BOARD_HEAD + BOARD_PAD * 2 + rows * thumbH + (rows - 1) * BOARD_GAP;
}

export interface BoardPlacement { key: BoardKind; x: number; y: number; h: number }

/** Xếp các bảng thành một cột dọc bắt đầu từ (x, y). */
export function layoutBoards(groups: Array<{ key: BoardKind; items: unknown[] }>, x: number, y: number): BoardPlacement[] {
  let cursor = y;
  return groups.map((g) => {
    const h = boardHeight(g.items.length);
    const p = { key: g.key, x, y: cursor, h };
    cursor += h + BOARD_SPACING;
    return p;
  });
}
