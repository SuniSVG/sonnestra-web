'use client';

import { useEffect, useState } from 'react';

/**
 * Chỉ báo trạng thái kết nối Gradio, chỉ hiện với admin (API trả 401/403 thì ẩn).
 * Đọc /api/chat/health mỗi 30 giây, giống gradio-chat. Bấm để xem bước lỗi và cảnh báo cấu hình.
 */

interface HealthResponse {
  hidden?: boolean;
  ok: boolean;
  gradio: { ok: boolean; stage: string; message: string; endpoint?: string; latencyMs: number };
  config?: { gradioHost: string; apiName: string; historyFormat: string; worker: string };
  warnings?: string[];
}

const INTERVAL_MS = 30_000;

export default function GradioStatus() {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    async function check() {
      try {
        const res = await fetch('/api/chat/health', { cache: 'no-store', credentials: 'same-origin' });
        if (res.status === 401 || res.status === 403) {
          if (alive) setHidden(true);
          return;
        }
        const json = (await res.json()) as HealthResponse;
        if (json.hidden) {
          if (alive) setHidden(true);
          return;
        }
        if (alive) setData(json);
      } catch {
        if (alive) {
          setData({ ok: false, gradio: { ok: false, stage: 'connect', message: 'Không tới được server', latencyMs: 0 } });
        }
      }
    }
    void check();
    const id = setInterval(check, INTERVAL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  if (hidden || !data) return null;

  const warnings = data.warnings ?? [];
  const label = data.gradio.ok ? 'Artes sẵn sàng' : 'Artes lỗi';
  const tone = data.gradio.ok && warnings.length === 0 ? 'ok' : data.gradio.ok ? 'warn' : 'bad';

  return (
    <div className="ac-gstat">
      <button
        type="button"
        className={`ac-gstat-btn ac-gstat-${tone}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title="Trạng thái kết nối Gradio (chỉ admin)"
      >
        <span className="ac-gstat-dot" aria-hidden="true" />
        {label}
      </button>
      {open && (
        <div className="ac-gstat-panel" role="status">
          <div>
            <strong>Bước:</strong> {data.gradio.stage} ({data.gradio.latencyMs} ms)
          </div>
          <div className="ac-gstat-msg">{data.gradio.message}</div>
          {data.config && (
            <div className="ac-gstat-cfg">
              Host: {data.config.gradioHost} · Endpoint: {data.gradio.endpoint ?? data.config.apiName} · Lịch sử:{' '}
              {data.config.historyFormat} · Worker: {data.config.worker}
            </div>
          )}
          {warnings.map((w) => (
            <div key={w} className="ac-gstat-warn">
              {w}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
