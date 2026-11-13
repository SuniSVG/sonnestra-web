/**
 * Cầu nối phía luồng giao diện tới VieNeu Web Worker.
 *
 * Model, ONNX Runtime và inference chạy trong worker (vieneu.worker.ts), nên giao diện
 * không bị khoá khi tạo giọng. API công khai giữ nguyên: /voice và node lookbook dùng
 * generateAudio() như trước. Một worker duy nhất phục vụ cả hai nơi, và model chỉ được
 * tải một lần cho cả phiên.
 */

import { VIENEU_SAMPLE_RATE } from './constants';
import type { WorkerRequest, WorkerResponse, WorkerSynthOptions } from './worker-protocol';

export type RuntimeStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RuntimeState {
  status: RuntimeStatus;
  /** g2p | voices | tokenizer | heads | backbone | codec | ready */
  stage: string;
  loaded: number;
  total: number;
  error: string | null;
}

const IDLE: RuntimeState = { status: 'idle', stage: '', loaded: 0, total: 0, error: null };
let state: RuntimeState = IDLE;
const listeners = new Set<() => void>();

function setState(next: RuntimeState) {
  state = next;
  listeners.forEach((fn) => fn());
}

/** Trạng thái TẢI MODEL. Tiến trình tạo giọng được báo riêng qua onChunk. */
export function getRuntimeState(): RuntimeState {
  return state;
}

export function subscribeRuntime(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export interface GeneratedAudio {
  /** URL blob của file WAV, dùng cho thẻ audio và link tải. Gọi revokeGenerated() khi bỏ. */
  url: string;
  blob: Blob;
  seconds: number;
  voiceId: string;
  chunks: number;
}

interface Pending {
  onChunk?: (done: number, total: number) => void;
  resolve: (audio: GeneratedAudio) => void;
  reject: (err: Error) => void;
}

let worker: Worker | null = null;
let nextRequestId = 1;
const pending = new Map<number, Pending>();

/** Lỗi huỷ theo đúng quy ước của fetch: name = AbortError. */
function abortError(): DOMException {
  return new DOMException('Đã dừng tạo giọng', 'AbortError');
}

export function isAbortError(err: unknown): boolean {
  return (err as { name?: unknown } | null)?.name === 'AbortError';
}

function getWorker(): Worker {
  if (worker) return worker;
  if (typeof Worker === 'undefined') {
    throw new Error('Trình duyệt này không hỗ trợ Web Worker nên không thể tạo giọng.');
  }
  const created = new Worker(new URL('./vieneu.worker.ts', import.meta.url));
  created.onmessage = (event: MessageEvent<WorkerResponse>) => handleMessage(event.data);
  created.onerror = (event) => {
    const detail = event.message ? ` (${event.message})` : '';
    crash(created, `Tiến trình nền của VieNeu gặp lỗi${detail}. Hãy thử tạo lại giọng.`);
  };
  created.onmessageerror = () => {
    crash(created, 'Không đọc được dữ liệu từ tiến trình nền của VieNeu. Hãy thử tạo lại giọng.');
  };
  worker = created;
  return created;
}

/** Worker hỏng: huỷ mọi yêu cầu đang chờ, báo lỗi, và để lần sau dựng worker mới. */
function crash(failed: Worker, message: string) {
  if (worker !== failed) return;
  worker = null;
  failed.terminate();
  const waiting = [...pending.values()];
  pending.clear();
  waiting.forEach((p) => p.reject(new Error(message)));
  setState({ status: 'error', stage: '', loaded: 0, total: 0, error: message });
}

function handleMessage(msg: WorkerResponse) {
  switch (msg.type) {
    case 'load-progress':
      setState({ status: 'loading', stage: msg.stage, loaded: msg.loaded, total: msg.total, error: null });
      return;
    case 'load-ready':
      setState({ status: 'ready', stage: 'ready', loaded: 1, total: 1, error: null });
      return;
    case 'load-error':
      setState({ status: 'error', stage: '', loaded: 0, total: 0, error: msg.message });
      return;
    case 'synth-progress':
      pending.get(msg.id)?.onChunk?.(msg.done, msg.total);
      return;
    case 'synth-result': {
      const p = pending.get(msg.id);
      if (!p) return; // đã bị huỷ phía giao diện, bỏ kết quả
      pending.delete(msg.id);
      const blob = new Blob([msg.wav], { type: 'audio/wav' });
      p.resolve({
        url: URL.createObjectURL(blob),
        blob,
        seconds: msg.seconds,
        voiceId: msg.voiceId,
        chunks: msg.chunks,
      });
      return;
    }
    case 'synth-error': {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      if (msg.cancelled) p.reject(abortError());
      else p.reject(new Error(msg.message));
      return;
    }
  }
}

/**
 * Tạo giọng cho văn bản. Model được tải ở lần gọi đầu tiên và tái sử dụng sau đó.
 * Truyền signal để dừng: promise bị từ chối ngay với AbortError và worker được báo huỷ.
 */
export async function generateAudio(
  text: string,
  voiceId: string,
  opts: WorkerSynthOptions = {},
  onChunk?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<GeneratedAudio> {
  if (signal?.aborted) throw abortError();
  const w = getWorker();
  if (state.status === 'idle' || state.status === 'error') {
    setState({ status: 'loading', stage: 'voices', loaded: 0, total: 0, error: null });
  }

  const id = nextRequestId++;
  return new Promise<GeneratedAudio>((resolve, reject) => {
    const detach = () => signal?.removeEventListener('abort', onAbort);
    const onAbort = () => {
      if (!pending.delete(id)) return;
      const cancel: WorkerRequest = { type: 'cancel', id };
      w.postMessage(cancel);
      detach();
      reject(abortError());
    };
    pending.set(id, {
      onChunk,
      resolve: (audio) => {
        detach();
        resolve(audio);
      },
      reject: (err) => {
        detach();
        reject(err);
      },
    });
    signal?.addEventListener('abort', onAbort, { once: true });
    const request: WorkerRequest = { type: 'synth', id, text, voiceId, opts };
    w.postMessage(request);
  });
}

export function revokeGenerated(url: string | null | undefined): void {
  if (url) URL.revokeObjectURL(url);
}

export function downloadGenerated(audio: { url: string }, filename: string): void {
  const a = document.createElement('a');
  a.href = audio.url;
  a.download = filename.endsWith('.wav') ? filename : `${filename}.wav`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export const OUTPUT_SAMPLE_RATE = VIENEU_SAMPLE_RATE;
