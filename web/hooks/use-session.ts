'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createSupabaseBrowserClient, hasAuthCookie } from '@/lib/supabase/browser';
import { isSecondaryAuthHostname } from '@/lib/supabase/host';

export interface SessionState {
  user: User | null;
  loading: boolean;
}

/*
 * Store dùng chung cho cả trang: chỉ kiểm tra phiên MỘT lần trong trình duyệt.
 * Trước đây mỗi component (AppShell, AuthGate, Navbar...) tự gọi getUser() qua mạng
 * nên mỗi lần chuyển trang đều chờ thêm 0.3–1s và hiện "đang kiểm tra".
 */
let shared: SessionState = { user: null, loading: true };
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
    // Khi tab được mở lại, đọc session mới nhất từ cookie (có thể đã được trang khác làm mới).
    // getSession chỉ làm mới khi token đã hết hạn nên không tốn thêm lượt mạng.
    // Tên miền phụ không làm mới khi mở lại tab (việc đó thuộc tên miền chính).
    const secondary = typeof window !== 'undefined' && isSecondaryAuthHostname(window.location.hostname);
    if (typeof document !== 'undefined' && !secondary) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') supabase.auth.getSession().catch(() => {});
      });
    }
    // Không gọi getSession() riêng lúc khởi động: onAuthStateChange đã phát INITIAL_SESSION (có thể làm mới token).
    // Gọi thêm một lần nữa trong cùng tab sẽ dùng lại refresh token vừa dùng và gây refresh_token_already_used.
    // Khi làm mới thất bại nhưng cookie vẫn còn (ví dụ tab khác vừa đổi token), đọc lại cookie một lần
    // thay vì coi như đã đăng xuất. Đăng xuất chủ động xóa cookie nên không kích hoạt nhánh này.
    let recovering = false;
    supabase.auth.onAuthStateChange((event, session) => {
      const lostSession = !session && (event === 'SIGNED_OUT' || event === 'INITIAL_SESSION');
      if (lostSession && !recovering && hasAuthCookie()) {
        recovering = true;
        setTimeout(async () => {
          try {
            const { data } = await supabase.auth.getSession();
            if (data.session) {
              publish({ user: data.session.user, loading: false });
            } else {
              // Cookie không còn dùng được: xóa để lần tải trang sau không lặp lại lỗi
              await supabase.auth.signOut({ scope: 'local' });
              publish({ user: null, loading: false });
            }
          } catch {
            publish({ user: null, loading: false });
          } finally {
            recovering = false;
          }
        }, 300);
        return;
      }
      if (recovering) return;
      publish({ user: session?.user ?? null, loading: false });
    });
  } catch (err) {
    console.error('[useSession]', err);
    publish({ user: null, loading: false });
  }
}

/** Theo dõi phiên đăng nhập trong trình duyệt, dùng chung một nguồn cho mọi component. */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>(shared);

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
