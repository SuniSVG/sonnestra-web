'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Mail, ArrowRight, CheckCircle2, AlertCircle, Video } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const ERROR_TEXT: Record<string, string> = {
  invalid_link: 'Liên kết đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại.',
};

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nextPath, setNextPath] = useState<string>('/dashboard');

  // Lỗi từ /auth/confirm và đường dẫn cần quay lại sau khi đăng nhập
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('error');
    if (code) setErrorMessage(ERROR_TEXT[code] ?? 'Đăng nhập không thành công.');
    const next = params.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) setNextPath(next);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          // Email chứa link tới /auth/confirm (xem README: cấu hình template của Supabase)
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(nextPath)}`,
          shouldCreateUser: true,
        },
      });

      if (error) {
        const isRateLimit = error.status === 429;
        setErrorMessage(
          isRateLimit
            ? 'Bạn đã yêu cầu quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.'
            : 'Không thể gửi email đăng nhập lúc này. Vui lòng thử lại sau.'
        );
      } else {
        setSuccessMessage(trimmed);
      }
    } catch {
      setErrorMessage('Lỗi kết nối. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 shadow-2xl relative">
          <div className="text-center space-y-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FF9F1C] to-[#FFB347] flex items-center justify-center text-[#0B1220] mx-auto shadow-lg shadow-[#FF9F1C]/20">
              <Video className="w-6 h-6 fill-current" />
            </div>
            <h1 className="text-2xl font-bold text-[#F8FAFC]">Đăng nhập vào {BRAND.name}</h1>
            <p className="text-xs text-[#94A3B8]">
              Nhập email để nhận liên kết đăng nhập. Chưa có tài khoản? Nhập email tương tự để tự động đăng ký. Không cần mật khẩu.
            </p>
          </div>

          {successMessage ? (
            <div className="bg-[#1A2540] border border-[#34D399]/40 rounded-xl p-5 space-y-4 text-center">
              <div className="w-10 h-10 rounded-full bg-[#34D399]/10 text-[#34D399] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[#34D399]">Kiểm tra hộp thư của bạn</h2>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Chúng tôi vừa gửi liên kết đăng nhập tới <strong className="text-[#F8FAFC]">{successMessage}</strong>. Nhấp vào liên kết trong thư để vào tài khoản.
              </p>
              <button
                onClick={() => {
                  setSuccessMessage(null);
                  setEmail('');
                }}
                className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] underline pt-2"
              >
                Gửi lại với email khác
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div className="bg-[#F87171]/10 border border-[#F87171]/40 rounded-xl p-3.5 flex items-start gap-3 text-xs text-[#F87171]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-semibold text-[#F8FAFC] uppercase tracking-wider">
                  Địa chỉ Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="creator@sonnestra.vn"
                    required
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl pl-10 pr-4 py-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#FF9F1C] hover:bg-[#FFB347] disabled:opacity-50 text-[#0B1220] py-3.5 rounded-full font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#FF9F1C]/20 hover:scale-[1.02] active:scale-[0.98]"
              >
                {loading ? (
                  <span>Đang gửi liên kết...</span>
                ) : (
                  <>
                    <span>Gửi liên kết đăng nhập</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-4 text-center border-t border-[#1A2540]">
                <p className="text-[11px] text-[#94A3B8]">
                  Bằng cách đăng nhập, bạn đồng ý với{' '}
                  <Link href="/terms" className="text-[#FF9F1C] hover:underline">
                    Điều khoản dịch vụ
                  </Link>{' '}
                  và{' '}
                  <Link href="/privacy" className="text-[#FF9F1C] hover:underline">
                    Chính sách bảo mật
                  </Link>
                  .
                </p>
              </div>
            </form>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
