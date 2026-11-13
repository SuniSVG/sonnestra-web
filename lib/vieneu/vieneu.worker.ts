/**
 * Điểm vào của VieNeu Web Worker. Được tạo bằng new Worker(new URL(...)) nên bundler
 * đóng gói thành file cùng origin. Toàn bộ logic nằm trong worker-host.ts.
 */

import { createWorkerHost } from './worker-host';
import type { WorkerRequest, WorkerResponse } from './worker-protocol';

interface WorkerScope {
  postMessage(message: WorkerResponse, transfer: Transferable[]): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
}

const scope = self as unknown as WorkerScope;
const host = createWorkerHost((message, transfer) => scope.postMessage(message, transfer));

scope.onmessage = (event: MessageEvent<WorkerRequest>) => {
  void host.handle(event.data);
};
