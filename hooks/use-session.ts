'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export interface SessionState {
  user: User | null;
  loading: boolean;
}

/*
 * Store dùng chung cho cả trang: chỉ kiểm tra phiên MỘT lần trong trình duyệt.
 * Trước đây mỗi component (AppShell, AuthGate, Navbar...) tự gọi getUser() qua mạng
 * nên mỗi lần chuyển trang đều chờ thêm 0.3–1s và hiện "đang kiểm tra".
 */
const INITIAL_SESSION: SessionState = { user: null, loading: true };
let shared: SessionState = INITIAL_SESSION;
let started = false;
const listeners = new Set<(s: SessionState) => void>();

function publish(next: SessionState) {
  shared = next;
  listeners.forEach((fn) => fn(next));
}

function start() {
  if (started) return;
  started = true;
  try {
    const supabase = createSupabaseBrowserClient();
    // getSession đọc phiên đã lưu sẵn trong trình duyệt, không tốn một lượt mạng như getUser.
    supabase.auth
      .getSession()
      .then(({ data }) => publish({ user: data.session?.user ?? null, loading: false }))
      .catch(() => publish({ user: null, loading: false }));
    supabase.auth.onAuthStateChange((_event, session) => {
      publish({ user: session?.user ?? null, loading: false });
    });
  } catch (err) {
    console.error('[useSession]', err);
    publish({ user: null, loading: false });
  }
}

/** Theo dõi phiên đăng nhập trong trình duyệt, dùng chung một nguồn cho mọi component. */
export function useSession(): SessionState {
  // Lần render đầu PHẢI giống server (loading: true). Nếu lấy `shared` ngay ở đây, một phần Suspense
  // được hydrate muộn có thể thấy phiên đã có sẵn và lệch với HTML server (React #418).
  // Trạng thái thật được đồng bộ ngay sau khi hydrate, trong effect.
  const [state, setState] = useState<SessionState>(INITIAL_SESSION);

  useEffect(() => {
    listeners.add(setState);
    start();
    setState(shared);
    return () => {
      listeners.delete(setState);
    };
  }, []);

  return state;
}

export function displayNameOf(user: User | null): string {
  if (!user) return '';
  const meta = user.user_metadata as { full_name?: string; name?: string } | undefined;
  return (meta?.full_name || meta?.name || user.email?.split('@')[0] || 'Người dùng').trim();
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
}
