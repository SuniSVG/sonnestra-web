'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Video,
  User,
  Clapperboard,
  Zap,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

type Mode = 'login' | 'register';

const ERROR_TEXT: Record<string, string> = {
  invalid_link: 'Liên kết đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng gửi lại.',
};

const BENEFITS = [
  {
    icon: Clapperboard,
    title: 'Tạo video AI chuẩn điện ảnh',
    text: 'Từ chữ hoặc ảnh có sẵn, lên đến chuỗi video dài 15 giây.',
  },
  {
    icon: Zap,
    title: 'Theo dõi tiến độ theo thời gian thực',
    text: 'Mỗi tác vụ hiển thị trạng thái rõ ràng từ lúc xếp hàng đến khi hoàn thành.',
  },
  {
    icon: ShieldCheck,
    title: 'Credit minh bạch, hoàn khi lỗi hệ thống',
    text: 'Mọi giao dịch credit đều được ghi lại. Tác vụ lỗi do hệ thống sẽ được hoàn credit.',
  },
];

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successEmail, setSuccessEmail] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nextPath, setNextPath] = useState<string>('/dashboard');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('error');
    if (code) setErrorMessage(ERROR_TEXT[code] ?? 'Đăng nhập không thành công.');
    const next = params.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) setNextPath(next);
    if (params.get('mode') === 'register') setMode('register');
  }, []);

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
      setErrorMessage('Vui lòng đồng ý với Điều khoản dịch vụ để tiếp tục.');
      return;
    }
    setErrorMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: buildRedirectTo() },
      });
      if (error) setErrorMessage('Không thể đăng nhập bằng Google. Vui lòng thử lại.');
    } catch {
      setErrorMessage('Chưa cấu hình đăng nhập. Kiểm tra biến môi trường Supabase trên máy chủ.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (mode === 'register') {
      if (trimmedName.length < 2) {
        setErrorMessage('Vui lòng nhập họ và tên (ít nhất 2 ký tự).');
        return;
      }
      if (!agreed) {
        setErrorMessage('Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.');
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
          setErrorMessage('Bạn đã yêu cầu quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.');
        } else if (mode === 'login' && /signup|not allowed|not found/i.test(error.message)) {
          setErrorMessage('Email này chưa có tài khoản. Hãy chuyển sang "Đăng ký" để tạo tài khoản.');
        } else {
          setErrorMessage('Không thể gửi email lúc này. Vui lòng thử lại sau.');
        }
      } else {
        setSuccessEmail(trimmedEmail);
      }
    } catch {
      setErrorMessage('Lỗi kết nối. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === 'register';
  const needsLoginForCreate = nextPath.startsWith('/create');

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 bg-dots">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid lg:grid-cols-2 gap-12 items-center">
          {/* Cột trái: giới thiệu (ẩn trên điện thoại) */}
          <div className="hidden lg:block animate-fade-up">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF9F1C] bg-[#FF9F1C]/10 border border-[#FF9F1C]/20 px-3 py-1 rounded-full">
              <Video className="w-3.5 h-3.5 fill-current" />
              <span>{BRAND.name} · AI Video Platform</span>
            </div>
            <h2 className="mt-6 text-4xl font-bold leading-tight">
              Biến ý tưởng thành <span className="gradient-text">video điện ảnh</span> trong vài phút.
            </h2>
            <ul className="mt-10 space-y-6">
              {BENEFITS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-[#121B2E] border border-[#26324D] text-[#FF9F1C] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold">{title}</div>
                    <p className="text-sm text-[#94A3B8] mt-1 leading-relaxed">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột phải: thẻ đăng nhập / đăng ký */}
          <div className="glass animate-fade-up w-full max-w-md mx-auto rounded-3xl p-6 sm:p-8">
            <div className="text-center space-y-2 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF9F1C] to-[#FFB347] flex items-center justify-center text-[#0B1220] mx-auto shadow-lg shadow-[#FF9F1C]/20 lg:hidden">
                <Video className="w-6 h-6 fill-current" />
              </div>
              <h1 className="text-2xl font-bold">
                {isRegister ? `Tạo tài khoản ${BRAND.name}` : `Chào mừng trở lại`}
              </h1>
              <p className="text-xs text-[#94A3B8]">
                {isRegister
                  ? 'Không cần mật khẩu. Chúng tôi sẽ gửi một liên kết xác nhận tới email của bạn.'
                  : 'Nhập email để nhận liên kết đăng nhập. Không cần mật khẩu.'}
              </p>
            </div>

            {needsLoginForCreate && !successEmail && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#FF9F1C]/30 bg-[#FF9F1C]/10 p-3 text-xs text-[#FFD166]">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Đăng nhập để tạo video. Sau khi đăng nhập bạn sẽ được đưa tới trang tạo video.</span>
              </div>
            )}

            {successEmail ? (
              <div className="bg-[#1A2540] border border-[#34D399]/40 rounded-2xl p-5 space-y-4 text-center">
                <div className="w-10 h-10 rounded-full bg-[#34D399]/10 text-[#34D399] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-base font-bold text-[#34D399]">Kiểm tra hộp thư của bạn</h2>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Chúng tôi vừa gửi liên kết tới <strong className="text-[#F8FAFC] break-all">{successEmail}</strong>.
                  Nhấn vào liên kết trong thư để {isRegister ? 'hoàn tất đăng ký' : 'đăng nhập'}. Nếu không thấy thư, hãy kiểm tra mục Spam.
                </p>
                <button
                  onClick={() => {
                    setSuccessEmail(null);
                    setEmail('');
                  }}
                  className="text-xs text-[#94A3B8] hover:text-[#F8FAFC] underline underline-offset-4 pt-1"
                >
                  Dùng email khác
                </button>
              </div>
            ) : (
              <>
                {/* Chuyển chế độ */}
                <div role="tablist" className="grid grid-cols-2 gap-1 p-1 mb-6 rounded-full bg-[#0B1220] border border-[#26324D]">
                  {(['login', 'register'] as Mode[]).map((m) => (
                    <button
                      key={m}
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => switchMode(m)}
                      className={`py-2 rounded-full text-sm font-semibold transition-all ${
                        mode === m
                          ? 'bg-[#FF9F1C] text-[#0B1220] shadow-md shadow-[#FF9F1C]/20'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {m === 'login' ? 'Đăng nhập' : 'Đăng ký'}
                    </button>
                  ))}
                </div>

                <button type="button" onClick={handleGoogle} className="w-full bg-white hover:bg-[#F1F5F9] text-[#0B1220] py-3 rounded-full font-semibold text-sm transition-colors flex items-center justify-center gap-2">
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                  </svg>
                  <span>{isRegister ? 'Đăng ký với Google' : 'Tiếp tục với Google'}</span>
                </button>

                <div className="flex items-center gap-3 my-5 text-[11px] text-[#64748B]">
                  <div className="flex-1 h-px bg-[#26324D]" />
                  <span>hoặc dùng email</span>
                  <div className="flex-1 h-px bg-[#26324D]" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {errorMessage && (
                    <div role="alert" className="bg-[#F87171]/10 border border-[#F87171]/40 rounded-xl p-3.5 flex items-start gap-3 text-xs text-[#F87171]">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {isRegister && (
                    <Field id="fullname" label="Họ và tên">
                      <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="fullname"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nguyễn Văn A"
                        maxLength={60}
                        className={inputClass}
                      />
                    </Field>
                  )}

                  <Field id="email" label="Địa chỉ email">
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
                        Tôi đồng ý với{' '}
                        <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>{' '}
                        và{' '}
                        <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
                      </span>
                    </label>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full"
                  >
                    {loading ? (
                      <span>Đang gửi liên kết...</span>
                    ) : (
                      <>
                        <span>{isRegister ? 'Tạo tài khoản' : 'Gửi liên kết đăng nhập'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {!isRegister && (
                    <p className="text-center text-xs text-[#94A3B8]">
                      Chưa có tài khoản?{' '}
                      <button type="button" onClick={() => switchMode('register')} className="text-[#FF9F1C] hover:underline font-semibold">
                        Đăng ký miễn phí
                      </button>
                    </p>
                  )}
                </form>
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

const inputClass =
  'w-full bg-[#0B1220] border border-[#26324D] rounded-xl pl-10 pr-4 py-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#FF9F1C] focus:ring-1 focus:ring-[#FF9F1C] outline-none transition-colors';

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
