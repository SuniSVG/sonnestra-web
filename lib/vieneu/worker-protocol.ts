/**
 * Giao thức message giữa luồng giao diện và VieNeu Web Worker.
 * Chỉ truyền dữ liệu có thể sao chép qua postMessage: không có hàm, không có rand.
 * Âm thanh trả về là buffer WAV được chuyển giao (transfer), không sao chép.
 */

import type { SynthesisOptions } from './engine';

/** Tuỳ chọn gửi sang worker. rand và shouldCancel là hàm nên không đi qua ranh giới luồng. */
export type WorkerSynthOptions = Omit<SynthesisOptions, 'rand' | 'shouldCancel'>;

export type WorkerRequest =
  | { type: 'synth'; id: number; text: string; voiceId: string; opts: WorkerSynthOptions }
  | { type: 'cancel'; id: number };

export type WorkerResponse =
  /** Tiến trình tải model (chỉ phát khi đang tải lần đầu hoặc lần sau khi lỗi). */
  | { type: 'load-progress'; stage: string; loaded: number; total: number }
  | { type: 'load-ready' }
  | { type: 'load-error'; message: string }
  /** Tiến trình tạo giọng, tách riêng khỏi tiến trình tải model. */
  | { type: 'synth-progress'; id: number; done: number; total: number }
  | {
      type: 'synth-result';
      id: number;
      wav: ArrayBuffer;
      seconds: number;
      voiceId: string;
      chunks: number;
    }
  | { type: 'synth-error'; id: number; message: string; cancelled: boolean };
