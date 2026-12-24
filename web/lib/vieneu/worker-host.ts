/**
 * Logic phía worker, tách khỏi `self` để kiểm thử được trong Node.
 *
 * Giữ đúng một VieNeuEngine cho suốt vòng đời worker: model được tải và khởi tạo
 * ONNX session một lần, mọi yêu cầu sau đó chỉ chạy inference.
 */

import { loadVieNeu, SynthesisCancelledError, type VieNeuEngine } from './engine';
import { loadSeaG2p } from './phonemize';
import { loadVoiceCatalog } from './voices';
import { encodeWav } from './wav';
import type { WorkerRequest, WorkerResponse } from './worker-protocol';

export type PostFn = (message: WorkerResponse, transfer: Transferable[]) => void;

/** Tải toàn bộ engine. Tách ra để test thay bằng model giả. */
export type EngineLoader = (onProgress: (stage: string, loaded: number, total: number) => void) => Promise<VieNeuEngine>;

export const defaultEngineLoader: EngineLoader = async (onProgress) => {
  onProgress('voices', 0, 0);
  const catalog = await loadVoiceCatalog();
  const g2p = await loadSeaG2p((loaded, total) => onProgress('g2p', loaded, total));
  return loadVieNeu({ catalog, g2p, onProgress });
};

function messageOf(err: unknown): string {
  return err instanceof Error && err.message ? err.message : 'Lỗi không xác định';
}

export function createWorkerHost(post: PostFn, loadEngine: EngineLoader = defaultEngineLoader) {
  let enginePromise: Promise<VieNeuEngine> | null = null;
  /** Các yêu cầu đang chạy, để chỉ ghi nhận huỷ cho đúng yêu cầu còn hiệu lực. */
  const active = new Set<number>();
  const cancelled = new Set<number>();

  function ensureEngine(): Promise<VieNeuEngine> {
    if (!enginePromise) {
      enginePromise = loadEngine((stage, loaded, total) => {
        if (stage === 'ready') return;
        post({ type: 'load-progress', stage, loaded, total }, []);
      }).then(
        (engine) => {
          post({ type: 'load-ready' }, []);
          return engine;
        },
        (err: unknown) => {
          // Lỗi tải: xoá promise để lần sau thử lại từ đầu.
          enginePromise = null;
          post({ type: 'load-error', message: messageOf(err) }, []);
          throw err;
        },
      );
    }
    return enginePromise;
  }

  async function synth(id: number, text: string, voiceId: string, opts: Extract<WorkerRequest, { type: 'synth' }>['opts']) {
    try {
      const engine = await ensureEngine();
      const result = await engine.synthesize(
        text,
        voiceId,
        { ...opts, shouldCancel: () => cancelled.has(id) },
        (done, total) => post({ type: 'synth-progress', id, done, total }, []),
      );
      const wav = encodeWav(result.samples, result.sampleRate).buffer as ArrayBuffer;
      post(
        {
          type: 'synth-result',
          id,
          wav,
          seconds: result.samples.length / result.sampleRate,
          voiceId: result.voiceId,
          chunks: result.chunks,
        },
        [wav],
      );
    } catch (err) {
      const wasCancelled = err instanceof SynthesisCancelledError || cancelled.has(id);
      post(
        {
          type: 'synth-error',
          id,
          message: wasCancelled ? 'Đã dừng tạo giọng' : messageOf(err),
          cancelled: wasCancelled,
        },
        [],
      );
    } finally {
      active.delete(id);
      cancelled.delete(id);
    }
  }

  return {
    handle(msg: WorkerRequest): Promise<void> {
      if (msg.type === 'cancel') {
        if (active.has(msg.id)) cancelled.add(msg.id);
        return Promise.resolve();
      }
      // Đánh dấu đang chạy đồng bộ, trước mọi await, để cancel đến ngay sau vẫn có hiệu lực.
      active.add(msg.id);
      return synth(msg.id, msg.text, msg.voiceId, msg.opts);
    },
  };
}
