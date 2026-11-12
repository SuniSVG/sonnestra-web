'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export interface SessionState {
  user: User | null;
  loading: boolean;
}

/** Theo dõi phiên đăng nhập trong trình duyệt, cập nhật khi đăng nhập/đăng xuất. */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ user: null, loading: true });

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    try {
      const supabase = createSupabaseBrowserClient();
      supabase.auth.getUser().then(({ data }) => {
        if (active) setState({ user: data.user ?? null, loading: false });
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setState({ user: session?.user ?? null, loading: false });
      });
      unsubscribe = () => sub.subscription.unsubscribe();
    } catch (err) {
      console.error('[useSession]', err);
      if (active) setState({ user: null, loading: false });
    }

    return () => {
      active = false;
      unsubscribe?.();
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
