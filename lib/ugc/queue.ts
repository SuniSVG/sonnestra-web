/**
 * Hàng đợi gửi việc UGC lên VPS, theo mô hình hàng đợi video quà của Kurumi (src/videoqueue.js):
 * - Mỗi lúc chỉ chạy một việc. Xong (thành công, lỗi hoặc hết giờ) mới chạy việc kế tiếp.
 * - Khi đầy, bỏ việc cũ nhất đang chờ (không bỏ việc đang chạy).
 * - Có chốt thời gian: việc treo quá lâu bị đánh dấu lỗi để hàng đợi không bị kẹt.
 * Không phụ thuộc React hay trình duyệt: mọi thứ bên ngoài (thời gian, hẹn giờ, lệnh gửi) được truyền vào.
 */

export type UgcJobStatus = 'queued' | 'running' | 'sent' | 'failed' | 'dropped' | 'cancelled';

export interface UgcJobInput {
  promptId: string;
  title: string;
  prompt: string;
  durationSec: number;
}

export interface UgcJob extends UgcJobInput {
  id: string;
  status: UgcJobStatus;
  error?: string;
}

export type UgcRunResult = { ok: true } | { ok: false; error: string };

export interface UgcQueueOptions {
  limit: number;
  /** Gửi một việc lên VPS. Trả về ok=true khi VPS đã nhận việc. */
  run: (job: UgcJob) => Promise<UgcRunResult>;
  timeoutMs: number;
  onChange?: (jobs: UgcJob[]) => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
}

export interface UgcQueue {
  enqueue(input: UgcJobInput): string | null;
  cancel(id: string): boolean;
  clearWaiting(): number;
  snapshot(): UgcJob[];
  isBusy(): boolean;
}

const HISTORY_MAX = 100;

export function createUgcQueue(opts: UgcQueueOptions): UgcQueue {
  const {
    limit,
    run,
    timeoutMs,
    onChange = () => {},
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
  } = opts;

  let seq = 0;
  let jobs: UgcJob[] = [];
  let running = false;

  const snapshot = () => jobs.map((j) => ({ ...j }));
  const emit = () => onChange(snapshot());

  function trimHistory() {
    if (jobs.length <= HISTORY_MAX) return;
    // Chỉ cắt các việc đã kết thúc, giữ lại việc đang chờ và đang chạy
    const keepFrom = jobs.length - HISTORY_MAX;
    jobs = jobs.filter((j, i) => i >= keepFrom || j.status === 'queued' || j.status === 'running');
  }

  function pump() {
    if (running) return;
    const next = jobs.find((j) => j.status === 'queued');
    if (!next) {
      emit();
      return;
    }
    running = true;
    next.status = 'running';
    emit();

    let timer: unknown = null;
    const timeout = new Promise<UgcRunResult>((resolve) => {
      timer = setTimer(() => resolve({ ok: false, error: 'TIMEOUT' }), timeoutMs);
    });
    const attempt = Promise.resolve()
      .then(() => run({ ...next }))
      .catch((err: unknown) => ({
        ok: false as const,
        error: err instanceof Error ? err.name || 'RUN_ERROR' : 'RUN_ERROR',
      }));

    Promise.race([attempt, timeout]).then((result) => {
      clearTimer(timer);
      if (result.ok) {
        next.status = 'sent';
      } else {
        next.status = 'failed';
        next.error = result.error;
      }
      running = false;
      trimHistory();
      pump();
    });
  }

  return {
    enqueue(input) {
      const queued = jobs.filter((j) => j.status === 'queued');
      // Đầy thì bỏ việc cũ nhất đang chờ, giống hàng đợi comment của Kurumi
      let overflow = queued.length - Math.max(1, limit) + 1;
      for (const j of queued) {
        if (overflow <= 0) break;
        j.status = 'dropped';
        overflow--;
      }
      const id = `ugc-job-${++seq}`;
      jobs.push({ ...input, id, status: 'queued' });
      trimHistory();
      pump();
      return id;
    },

    cancel(id) {
      const job = jobs.find((j) => j.id === id);
      if (!job || job.status !== 'queued') return false;
      job.status = 'cancelled';
      emit();
      return true;
    },

    clearWaiting() {
      let n = 0;
      for (const j of jobs) {
        if (j.status === 'queued') {
          j.status = 'cancelled';
          n++;
        }
      }
      emit();
      return n;
    },

    snapshot,
    isBusy: () => running || jobs.some((j) => j.status === 'queued'),
  };
}
