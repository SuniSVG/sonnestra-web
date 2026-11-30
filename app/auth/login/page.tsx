'use client';

import React, { useEffect, useState } from 'react';
import Link from '@/components/i18n/LocalizedLink';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Mail, ArrowRight, CheckCircle2, AlertCircle, User, Info } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useLocale } from '@/components/i18n/LocaleProvider';

type Mode = 'login' | 'register';

const ERROR_TEXT_EN: Record<string, string> = {
  invalid_link: 'This sign-in link is invalid or has expired. Please send a new one.',
  link_expired: 'This sign-in link has expired or was already used. Please send a new link.',
  other_browser:
    'Open the link in the same browser and device where you clicked “Send sign-in link”. If it still fails, send a new link.',
};

const ERROR_TEXT: Record<string, string> = {
  invalid_link: 'Liên kết đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại.',
  link_expired: 'Liên kết đăng nhập đã hết hạn hoặc đã được sử dụng. Vui lòng gửi lại liên kết mới.',
  other_browser:
    'Hãy mở liên kết trong cùng trình duyệt và thiết bị mà bạn đã nhấn "Gửi liên kết đăng nhập". Nếu vẫn lỗi, hãy gửi lại liên kết.',
};

export default function LoginPage() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
  const [mode, setMode] = useState<Mode>('login');
  // Video nền chỉ tải trên máy tính và khi không bật chế độ tiết kiệm dữ liệu
  const [showBgVideo, setShowBgVideo] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 768px)').matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    setShowBgVideo(wide && !saveData);
  }, []);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successEmail, setSuccessEmail] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nextPath, setNextPath] = useState<string>('/');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('error');
    const detail = params.get('detail');
    if (code) {
      const map = en ? ERROR_TEXT_EN : ERROR_TEXT;
      const base = map[code] ?? (en ? 'Sign-in was not successful.' : 'Đăng nhập không thành công.');
      setErrorMessage(detail ? `${base} (${en ? 'Error code' : 'Mã lỗi'}: ${detail})` : base);
    }
    const next = params.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) setNextPath(next);
    if (params.get('mode') === 'register') setMode('register');
  }, [en]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrorMessage(null);
    setSuccessEmail(null);
  };

  // Chỉ đọc window khi người dùng thao tác (không đọc lúc render để tránh lỗi khi build)
  // redirectTo KHÔNG có query: Supabase so khớp chính xác với danh sách Redirect URLs,
  // query làm link không khớp và Supabase rơi về trang gốc. Đường dẫn "next" lưu trong cookie ngắn hạn.
  const buildRedirectTo = () => {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `sn_next=${encodeURIComponent(nextPath)}; path=/; max-age=600; SameSite=Lax${secure}`;
    return `${window.location.origin}/auth/confirm`;
  };

  const handleGoogle = async () => {
    if (mode === 'register' && !agreed) {
      setErrorMessage(v('Vui lòng đồng ý với Điều khoản dịch vụ để tiếp tục.', 'Please agree to the Terms of Service to continue.'));
      return;
    }
    setErrorMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: buildRedirectTo() },
      });
      if (error) setErrorMessage(v('Không thể đăng nhập bằng Google. Vui lòng thử lại.', 'Could not sign in with Google. Please try again.'));
    } catch {
      setErrorMessage(v('Chưa cấu hình đăng nhập. Kiểm tra biến môi trường Supabase trên máy chủ.', 'Sign-in is not configured. Check the Supabase environment variables on the server.'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage(v('Vui lòng nhập địa chỉ email hợp lệ.', 'Please enter a valid email address.'));
      return;
    }
    if (mode === 'register') {
      if (trimmedName.length < 2) {
        setErrorMessage(v('Vui lòng nhập họ và tên (ít nhất 2 ký tự).', 'Please enter your full name (at least 2 characters).'));
        return;
      }
      if (!agreed) {
        setErrorMessage(v('Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.', 'Please agree to the Terms of Service and Privacy Policy.'));
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmedEmail,
        options: {
          emailRedirectTo: buildRedirectTo(),
          // Đăng nhập: không tự tạo tài khoản mới. Đăng ký: tạo và gửi kèm họ tên.
          shouldCreateUser: mode === 'register',
          data: mode === 'register' ? { full_name: trimmedName } : undefined,
        },
      });

      if (error) {
        if (error.status === 429) {
          setErrorMessage(v('Bạn đã yêu cầu quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.', 'Too many requests. Please wait a few minutes and try again.'));
        } else if (mode === 'login' && /signup|not allowed|not found/i.test(error.message)) {
          setErrorMessage(v('Email này chưa có tài khoản. Hãy chuyển sang "Đăng ký" để tạo tài khoản.', 'This email has no account yet. Switch to "Sign up" to create one.'));
        } else {
          setErrorMessage(v('Không thể gửi email lúc này. Vui lòng thử lại sau.', 'We cannot send the email right now. Please try again later.'));
        }
      } else {
        setSuccessEmail(trimmedEmail);
      }
    } catch {
      setErrorMessage(v('Lỗi kết nối. Vui lòng thử lại sau.', 'Connection error. Please try again later.'));
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === 'register';
  const needsLoginForCreate = nextPath.startsWith('/create');

  return (
    <div className="relative min-h-screen bg-[#05080F] text-[#F8FAFC] flex flex-col overflow-hidden">
      {/* Nền video: làm mờ và tối để thẻ đăng nhập nổi bật */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/login-poster.jpg" alt="" className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-60" />
        {showBgVideo && <video
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster="/images/login-poster.jpg"
          className="absolute inset-0 w-full h-full object-cover scale-105 blur-[3px] motion-reduce:hidden"
        >
          <source src="/videos/login-bg.webm" type="video/webm" />
          <source src="/videos/login-bg.mp4" type="video/mp4" />
        </video>}
        <div className="absolute inset-0 bg-[#05080F]/60" />
        <div className="absolute inset-0 bg-[#05080F]/30" />
      </div>

      <div className="relative z-10">
        <Navbar />
      </div>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
        <div className="animate-fade-up w-full max-w-md rounded-3xl border border-white/10 bg-[#0B1220]/55 backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] p-6 sm:p-8">
          <div className="text-center space-y-3 mb-7">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.png" alt="" width={161} height={128} aria-hidden className="h-12 w-auto mx-auto" />
            <h1 className="text-2xl font-bold">
              {isRegister
                ? v(`Tạo tài khoản ${BRAND.name}`, `Create your ${BRAND.name} account`)
                : v('Chào mừng trở lại', 'Welcome back')}
            </h1>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {isRegister
                ? v(
                    'Không cần mật khẩu. Chúng tôi sẽ gửi một liên kết xác nhận tới email của bạn.',
                    'No password needed. We will send a confirmation link to your email.'
                  )
                : v(
                    'Nhập email để nhận liên kết đăng nhập. Không cần mật khẩu.',
                    'Enter your email to receive a sign-in link. No password needed.'
                  )}
            </p>
          </div>

          {needsLoginForCreate && !successEmail && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#FF9F1C]/30 bg-[#FF9F1C]/10 p-3 text-xs text-[#FFD166]">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{v('Đăng nhập để tạo video. Sau khi đăng nhập bạn sẽ được đưa tới trang tạo video.', 'Sign in to create videos. After signing in you will be taken to the create page.')}</span>
            </div>
          )}

          {successEmail ? (
            <div className="bg-[#1A2540]/80 border border-[#34D399]/40 rounded-2xl p-5 space-y-4 text-center">
              <div className="w-10 h-10 rounded-full bg-[#34D399]/10 text-[#34D399] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[#34D399]">{v('Kiểm tra hộp thư của bạn', 'Check your inbox')}</h2>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                {en ? 'We just sent a link to ' : 'Chúng tôi vừa gửi liên kết tới '}
                <strong className="text-[#F8FAFC] break-all">{successEmail}</strong>.
                {en
                  ? ` Click the link in the email to ${isRegister ? 'complete sign-up' : 'sign in'}. If you cannot see it, check your Spam folder.`
                  : ` Nhấn vào liên kết trong thư để ${isRegister ? 'hoàn tất đăng ký' : 'đăng nhập'}. Nếu không thấy thư, hãy kiểm tra mục Spam.`}
              </p>
              <button
                onClick={() => {
                  setSuccessEmail(null);
                  setEmail('');
                }}
                className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-4 pt-1"
              >
                {v('Dùng email khác', 'Use a different email')}
              </button>
            </div>
          ) : (
            <>
              {/* Chuyển chế độ */}
              <div role="tablist" className="grid grid-cols-2 gap-1 p-1 mb-6 rounded-full bg-[#05080F]/70 border border-white/10">
                {(['login', 'register'] as Mode[]).map((m) => (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => switchMode(m)}
                    className={`py-2 rounded-full text-sm font-semibold transition-all ${
                      mode === m
                        ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {m === 'login' ? v('Đăng nhập', 'Log in') : v('Đăng ký', 'Sign up')}
                  </button>
                ))}
              </div>

              {errorMessage && (
                <div role="alert" className="mb-5 bg-[#F87171]/10 border border-[#F87171]/40 rounded-xl p-3.5 flex items-start gap-3 text-xs text-[#F87171]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogle}
                className="w-full bg-white hover:bg-[#F1F5F9] text-[#0B1220] py-3 rounded-full font-semibold text-sm transition-colors flex items-center justify-center gap-2.5"
              >
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                </svg>
                <span>{isRegister ? v('Đăng ký với Google', 'Sign up with Google') : v('Tiếp tục với Google', 'Continue with Google')}</span>
              </button>

              <div className="flex items-center gap-3 my-5 text-[11px] text-[#64748B]">
                <div className="flex-1 h-px bg-white/10" />
                <span>{v('hoặc dùng email', 'or use email')}</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {isRegister && (
                  <Field id="fullname" label={v('Họ và tên', 'Full name')}>
                    <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="fullname"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={v('Nguyễn Văn A', 'Jane Smith')}
                      maxLength={60}
                      className={inputClass}
                    />
                  </Field>
                )}

                <Field id="email" label={v('Địa chỉ email', 'Email address')}>
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="creator@sonnestra.vn"
                    required
                    className={inputClass}
                  />
                </Field>

                {isRegister && (
                  <label className="flex items-start gap-3 text-[11px] text-[#94A3B8] leading-relaxed cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#FF9F1C] shrink-0"
                    />
                    <span>
                      {v('Tôi đồng ý với', 'I agree to the')}{' '}
                      <Link href="/terms" className="text-[#FF9F1C] hover:underline">{v('Điều khoản dịch vụ', 'Terms of Service')}</Link>{' '}
                      {v('và', 'and')}{' '}
                      <Link href="/privacy" className="text-[#FF9F1C] hover:underline">{v('Chính sách bảo mật', 'Privacy Policy')}</Link>.
                    </span>
                  </label>
                )}

                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? (
                    <span>{v('Đang gửi liên kết...', 'Sending link...')}</span>
                  ) : (
                    <>
                      <span>{isRegister ? v('Tạo tài khoản', 'Create account') : v('Gửi liên kết đăng nhập', 'Send sign-in link')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {!isRegister && (
                  <p className="text-center text-xs text-[#94A3B8]">
                    {v('Chưa có tài khoản?', 'No account yet?')}{' '}
                    <button type="button" onClick={() => switchMode('register')} className="text-[#FF9F1C] hover:underline font-semibold">
                      {v('Đăng ký miễn phí', 'Sign up for free')}
                    </button>
                  </p>
                )}
              </form>

              <p className="mt-6 text-center text-[11px] text-[#64748B] leading-relaxed">
                {v('Bằng việc tiếp tục, bạn đồng ý với', 'By continuing, you agree to the')}{' '}
                <Link href="/terms" className="text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-2">{v('Điều khoản dịch vụ', 'Terms of Service')}</Link>{' '}
                {v('và', 'and')}{' '}
                <Link href="/privacy" className="text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-2">{v('Chính sách bảo mật', 'Privacy Policy')}</Link>.
              </p>
            </>
          )}
        </div>
      </main>

      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}

const inputClass =
  'w-full bg-[#05080F]/70 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none transition-colors';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider">
        {label}
      </label>
      <div className="relative">{children}</div>
    </div>
  );
}
