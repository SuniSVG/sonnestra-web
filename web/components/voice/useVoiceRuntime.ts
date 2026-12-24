'use client';

import { useEffect, useState } from 'react';
import { getRuntimeState, subscribeRuntime, type RuntimeState } from '@/lib/vieneu/runtime';
import { loadVoiceCatalog, type VoiceCatalog } from '@/lib/vieneu/voices';
import { isG2pInstalled } from '@/lib/vieneu/phonemize';

/** Trạng thái tải model, cập nhật theo từng bước tải. */
export function useVieneuRuntime(): RuntimeState {
  const [state, setState] = useState<RuntimeState>(() => getRuntimeState());
  useEffect(() => subscribeRuntime(() => setState(getRuntimeState())), []);
  return state;
}

/** Danh sách giọng; error có nội dung khi không tải được. */
export function useVoiceCatalog(): { catalog: VoiceCatalog | null; error: string | null } {
  const [catalog, setCatalog] = useState<VoiceCatalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadVoiceCatalog()
      .then((c) => alive && setCatalog(c))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : 'Không tải được giọng'));
    return () => {
      alive = false;
    };
  }, []);
  return { catalog, error };
}

/** Kiểm tra bộ phonemizer đã được build và đặt vào public/vieneu hay chưa. */
export function useG2pInstalled(): boolean | null {
  const [installed, setInstalled] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    isG2pInstalled().then((ok) => alive && setInstalled(ok));
    return () => {
      alive = false;
    };
  }, []);
  return installed;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
