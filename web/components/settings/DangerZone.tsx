'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { ACCOUNT_CONFIRM, WIPE_CONFIRM } from '@/lib/account/confirm';
import { pick } from '@/lib/i18n/pick';

type Action = 'wipe' | 'account';

/** Vùng nguy hiểm: xóa toàn bộ dữ liệu (giữ tài khoản) hoặc xóa tài khoản. Phải gõ đúng cụm xác nhận. */
export default function DangerZone() {
  const locale = useLocale();
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));
  const router = useRouter();
  const [action, setAction] = useState<Action | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const expected = action === 'account' ? ACCOUNT_CONFIRM : WIPE_CONFIRM;
  const canSubmit = !!action && text.trim() === expected && !busy;

  const close = () => { setAction(null); setText(''); setError(null); };

  const submit = async () => {
    if (!action || !canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(action === 'account' ? '/api/account/delete' : '/api/account/wipe-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: text }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.error?.message ?? v('Không thực hiện được. Vui lòng thử lại.', 'Could not complete. Please try again.'));
        return;
      }
      if (action === 'account') {
        // Tài khoản đã xóa: đăng xuất và xóa mọi thứ lưu trên trình duyệt
        try { await createSupabaseBrowserClient().auth.signOut(); } catch { /* phiên đã mất */ }
        try { window.localStorage.clear(); window.sessionStorage.clear(); } catch { /* bỏ qua */ }
        router.replace('/');
        return;
      }
      setDone(v('Đã xóa toàn bộ dữ liệu làm việc. Tài khoản và số dư token vẫn còn.', 'All work data was deleted. Your account and token balance remain.'));
      close();
      router.refresh();
    } catch {
      setError(v('Lỗi mạng. Vui lòng thử lại.', 'Network error. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#7F1D1D] bg-[#1A0F12] p-5 space-y-4" aria-labelledby="danger-zone-title">
      <div>
        <h2 id="danger-zone-title" className="text-sm font-bold text-[#FCA5A5]">
          {v('Vùng nguy hiểm', 'Danger zone')}
        </h2>
        <p className="text-xs text-[#94A3B8] leading-relaxed mt-1">
          {v('Các thao tác này không hoàn tác được.', 'These actions cannot be undone.')}
        </p>
      </div>

      {done && <p className="text-xs text-[#4ADE80]">{done}</p>}

      {!action && (
        <div className="grid sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => { setDone(null); setAction('wipe'); }} className="rounded-xl border border-[#B91C1C] px-4 py-3 text-left hover:bg-[#2A1418] transition-colors">
            <span className="block text-xs font-bold text-[#FCA5A5]">{v('Xóa toàn bộ dữ liệu', 'Delete all data')}</span>
            <span className="block text-[11px] text-[#94A3B8] mt-1 leading-relaxed">
              {v('Xóa job, video và ảnh đã tạo, ảnh tham chiếu, bố cục và khóa API. Giữ tài khoản và số dư token.',
                 'Deletes jobs, generated videos and images, reference images, layouts and API keys. Keeps your account and token balance.')}
            </span>
          </button>
          <button type="button" onClick={() => { setDone(null); setAction('account'); }} className="rounded-xl bg-[#B91C1C] px-4 py-3 text-left hover:bg-[#991B1B] transition-colors">
            <span className="block text-xs font-bold text-white">{v('Xóa tài khoản', 'Delete account')}</span>
            <span className="block text-[11px] text-[#FECACA] mt-1 leading-relaxed">
              {v('Xóa vĩnh viễn tài khoản, hồ sơ, job và lịch sử token. Lịch sử đơn hàng và thanh toán vẫn được giữ để đối soát. Số dư token còn lại sẽ mất.',
                 'Permanently deletes your account, profile, jobs and token history. Order and payment history is kept for reconciliation. Any remaining token balance is lost.')}
            </span>
          </button>
        </div>
      )}

      {action && (
        <div className="space-y-3">
          <p className="text-xs text-[#FCA5A5] leading-relaxed">
            {action === 'account'
              ? v('Bạn sắp xóa tài khoản. Bạn sẽ bị đăng xuất và không đăng nhập lại được bằng tài khoản này.',
                   'You are about to delete your account. You will be signed out and cannot sign in with this account again.')
              : v('Bạn sắp xóa toàn bộ dữ liệu làm việc. Thao tác này không hoàn tác được.',
                   'You are about to delete all work data. This cannot be undone.')}
          </p>
          <label className="block space-y-1.5">
            <span className="text-[11px] text-[#94A3B8]">
              {v('Gõ chính xác', 'Type exactly')} <code className="text-[#F8FAFC] font-bold">{expected}</code> {v('để xác nhận', 'to confirm')}
            </span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoComplete="off"
              className="w-full bg-[#0B1220] border border-[#7F1D1D] rounded-xl px-3 py-2.5 text-sm text-[#F8FAFC] focus:border-[#F87171] outline-none"
            />
          </label>
          {error && <p className="text-xs text-[#F87171]">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={close} disabled={busy} className="btn-secondary btn-sm">{v('Hủy', 'Cancel')}</button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={!canSubmit}
              className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              {busy ? v('Đang xóa...', 'Deleting...') : action === 'account' ? v('Xóa tài khoản', 'Delete account') : v('Xóa toàn bộ dữ liệu', 'Delete all data')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
