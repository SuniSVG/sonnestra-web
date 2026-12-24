'use client';

import { useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight,
  Code2,
  FileCode2,
  Folder,
  FolderOpen,
  History,
  Mail,
  MapPin,
  Menu,
  Mic,
  MessageSquare,
  Phone,
  X,
} from 'lucide-react';
import ChatSimulator from './ChatSimulator';
import { BRAND } from '@/config/brand';

// Three.js nặng, chỉ tải ở phía trình duyệt, không ảnh hưởng thời gian hiển thị đầu tiên.
const ThreeHero = dynamic(() => import('./ThreeHero'), { ssr: false });

const APP_HREF = '/chat/app';
const LOGIN_HREF = '/auth/login?next=/chat/app';
const SITE_URL = `https://${BRAND.domain}`;

const NAV = [
  { href: '#tinh-nang', label: 'Tính năng' },
  { href: '#minh-hoa', label: 'Giao diện' },
  { href: '#cach-dung', label: 'Cách dùng' },
  { href: '#hoi-dap', label: 'Hỏi đáp' },
];

const FEATURES = [
  {
    icon: MessageSquare,
    title: 'Trò chuyện tự nhiên',
    desc: 'Hỏi đáp, viết lách, lên ý tưởng và giải thích kiến thức với câu trả lời rõ ràng, sát ngữ cảnh.',
  },
  {
    icon: Code2,
    title: 'Viết và sửa mã nguồn',
    desc: 'Các file trong câu trả lời được gom thành cây thư mục. Xem từng file, tải xuống hoặc nhờ AI sửa đúng phần cần thay đổi.',
  },
  {
    icon: Mic,
    title: 'Nhập bằng giọng nói',
    desc: 'Ghi âm và chuyển thành chữ ngay trong khung chat, tiện khi bạn không tiện gõ phím.',
  },
  {
    icon: History,
    title: 'Lưu lịch sử hội thoại',
    desc: 'Mọi cuộc trò chuyện được lưu lại trong tài khoản. Đổi tên, ghim hoặc tìm lại bất cứ lúc nào.',
  },
];

const STEPS = [
  {
    n: '01',
    title: 'Đăng nhập tài khoản',
    desc: 'Dùng tài khoản SONNESTRA của bạn. Lịch sử trò chuyện sẽ gắn với tài khoản đó.',
  },
  {
    n: '02',
    title: 'Nhập câu hỏi hoặc nói',
    desc: 'Gõ yêu cầu bằng tiếng Việt tự nhiên, hoặc ghi âm để chuyển thành chữ ngay trong khung chat.',
  },
  {
    n: '03',
    title: 'Nhận, lưu và tiếp tục',
    desc: 'Đọc câu trả lời, sao chép hoặc tải file mã nguồn, rồi hỏi tiếp để chỉnh sửa đến khi ưng ý.',
  },
];

const FAQ = [
  {
    q: 'Có cần đăng nhập để dùng không?',
    a: 'Có. Artes Chat chỉ mở sau khi bạn đăng nhập, để lịch sử hội thoại được lưu trong tài khoản của bạn.',
  },
  {
    q: 'Làm sao xóa dữ liệu trò chuyện?',
    a: 'Bạn có thể xóa từng cuộc trò chuyện trong thanh bên, hoặc xóa toàn bộ dữ liệu trong phần cài đặt tài khoản.',
  },
  {
    q: 'Có nhập bằng giọng nói được không?',
    a: 'Được. Nhấn biểu tượng micro để ghi âm, nội dung sẽ được chuyển thành chữ ngay trong ô nhập.',
  },
  {
    q: 'Cần hỗ trợ thì liên hệ đâu?',
    a: `Gửi email tới ${BRAND.supportEmail} hoặc gọi ${BRAND.hotline}.`,
  },
];

export default function ChatLanding() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#070C1A] text-[#F8FAFC] antialiased">
      <Header menuOpen={menuOpen} onToggle={() => setMenuOpen((v) => !v)} onClose={() => setMenuOpen(false)} />

      <main>
        {/* HERO: three.js ở trên cùng, nội dung và khung chat phía trước */}
        <section className="relative isolate overflow-hidden pt-28 pb-20 sm:pt-32 lg:min-h-[100svh] lg:pb-24">
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#1B1450_0%,#070C1A_60%)]" />
            <ThreeHero />
            {/* Lớp phủ tối giúp chữ dễ đọc trên cả hai nền rộng và hẹp */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#070C1A]/30 via-[#070C1A]/55 to-[#070C1A]" />
            <div className="absolute inset-0 hidden bg-gradient-to-r from-[#070C1A]/75 via-[#070C1A]/20 to-transparent lg:block" />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div className="text-center lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#C4B5FD]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
                Artes 1.0 · SONNESTRA
              </p>
              <h1
                className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                Trợ lý AI để{' '}
                <span className="bg-gradient-to-r from-[#A78BFA] via-[#22D3EE] to-[#FFB347] bg-clip-text text-transparent">
                  trò chuyện, viết và lập trình
                </span>{' '}
                mỗi ngày
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg lg:mx-0">
                Hỏi đáp, soạn thảo văn bản, sửa mã nguồn và xử lý công việc hằng ngày trong một khung chat gọn gàng. Lịch sử
                được lưu lại để bạn quay về bất cứ lúc nào.
              </p>

              <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
                <Link
                  href={APP_HREF} prefetch={false}
                  className="btn-glow inline-flex w-full items-center justify-center gap-2 rounded-full px-8 py-3.5 text-base font-bold sm:w-auto"
                >
                  Mở Artes Chat
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#cach-dung"
                  className="inline-flex w-full items-center justify-center rounded-full border border-[#2A3A5C] px-8 py-3.5 font-semibold text-[#E2E8F0] transition-colors hover:border-[#8B5CF6] sm:w-auto"
                >
                  Xem cách hoạt động
                </a>
              </div>
              <p className="mt-4 text-sm text-[#64748B]">Cần đăng nhập tài khoản SONNESTRA để sử dụng.</p>
            </div>

            <div className="relative">
              <ChatSimulator />
            </div>
          </div>
        </section>

        {/* TÍNH NĂNG */}
        <section id="tinh-nang" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 py-20">
          <SectionHeading
            eyebrow="Tính năng"
            title="Mọi thứ bạn cần trong một khung chat"
            desc="Từ một câu hỏi nhanh đến một đoạn mã dài, Artes Chat giữ mạch làm việc của bạn liền mạch."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <article
                key={title}
                className="group rounded-2xl border border-[#1E2A44] bg-[#0E1628] p-6 transition-colors hover:border-[#8B5CF6]/60"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#C4B5FD] ring-1 ring-[#8B5CF6]/30">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-[#F8FAFC]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* MINH HỌA GIAO DIỆN */}
        <section id="minh-hoa" className="scroll-mt-24 mx-auto max-w-6xl space-y-24 px-4 sm:px-6 pb-20">
          <ShowcaseCode />
          <ShowcaseVoice />
        </section>

        {/* CÁCH DÙNG */}
        <section id="cach-dung" className="scroll-mt-24 border-y border-[#152039] bg-[#0A1122]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20">
            <SectionHeading eyebrow="Cách dùng" title="Ba bước để bắt đầu" />
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.n} className="relative rounded-2xl border border-[#1E2A44] bg-[#0E1628] p-7">
                  <span className="font-mono text-sm font-bold text-[#22D3EE]">{s.n}</span>
                  <h3 className="mt-3 text-xl font-bold text-[#F8FAFC]">{s.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* HỎI ĐÁP */}
        <section id="hoi-dap" className="scroll-mt-24 mx-auto max-w-3xl px-4 sm:px-6 py-20">
          <SectionHeading eyebrow="Hỏi đáp" title="Câu hỏi thường gặp" />
          <div className="mt-10 divide-y divide-[#1E2A44] rounded-2xl border border-[#1E2A44] bg-[#0E1628]">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold text-[#F8FAFC]">
                  {item.q}
                  <span className="text-[#8B5CF6] transition-transform group-open:rotate-45 text-xl leading-none" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA CUỐI */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
          <div className="relative overflow-hidden rounded-3xl border border-[#2A3A5C] bg-gradient-to-br from-[#1B1450] via-[#0E1628] to-[#0B2A36] px-6 py-14 text-center sm:px-12">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[#8B5CF6]/30 blur-3xl" />
            <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>
              Sẵn sàng bắt đầu cuộc trò chuyện đầu tiên?
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-[#94A3B8]">
              Đăng nhập tài khoản SONNESTRA và mở Artes Chat ngay bây giờ.
            </p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href={APP_HREF} prefetch={false}
                className="btn-glow inline-flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-base font-bold"
              >
                Mở Artes Chat
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={LOGIN_HREF} prefetch={false}
                className="inline-flex items-center justify-center rounded-full border border-[#2A3A5C] px-8 py-3.5 font-semibold text-[#E2E8F0] transition-colors hover:border-[#8B5CF6]"
              >
                Đăng nhập
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function Header({
  menuOpen,
  onToggle,
  onClose,
}: {
  menuOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-[#070C1A]/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Artes Chat">
          <Image src="/brand/logo-mark.png" alt="" width={32} height={26} priority className="h-7 w-auto" />
          <span className="text-base font-bold tracking-tight text-[#F8FAFC]">
            Artes <span className="text-[#94A3B8] font-medium">Chat</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Điều hướng chính">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="text-sm text-[#94A3B8] transition-colors hover:text-[#F8FAFC]">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link href={LOGIN_HREF} prefetch={false} className="text-sm font-semibold text-[#CBD5E1] transition-colors hover:text-white">
            Đăng nhập
          </Link>
          <Link
            href={APP_HREF} prefetch={false}
            className="btn-glow inline-flex items-center rounded-full px-5 py-2 text-sm font-bold"
          >
            Mở ứng dụng
          </Link>
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={menuOpen}
          aria-controls="menu-di-dong"
          aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#26324D] text-[#E2E8F0] md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {menuOpen && (
        <div id="menu-di-dong" className="border-t border-white/5 bg-[#070C1A]/95 px-4 pb-6 pt-3 md:hidden">
          <nav className="flex flex-col" aria-label="Điều hướng di động">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={onClose}
                className="border-b border-[#152039] py-3 text-[#E2E8F0]"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="mt-5 flex flex-col gap-3">
            <Link href={LOGIN_HREF} prefetch={false} onClick={onClose} className="rounded-full border border-[#2A3A5C] py-3 text-center font-semibold">
              Đăng nhập
            </Link>
            <Link href={APP_HREF} prefetch={false} onClick={onClose} className="btn-glow rounded-full py-3 text-center font-bold">
              Mở ứng dụng
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function SectionHeading({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#22D3EE]">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>
        {title}
      </h2>
      {desc && <p className="mt-4 text-[#94A3B8] leading-relaxed">{desc}</p>}
    </div>
  );
}

/** Minh họa: cây thư mục và đoạn mã, mô phỏng cách Artes Chat hiển thị file trong câu trả lời. */
function ShowcaseCode() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#22D3EE]">Mã nguồn</p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>
          Sửa mã nguồn không cần rời khung chat
        </h2>
        <p className="mt-5 leading-relaxed text-[#94A3B8]">
          Các file trong câu trả lời được gom thành cây thư mục. Xem từng file, tải xuống, hoặc nhờ AI sửa đúng phần cần
          thay đổi mà không phải dán lại cả đoạn dài.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#26324D] bg-[#0B1220] shadow-[0_30px_70px_-35px_rgba(0,0,0,0.9)]">
        <div className="flex border-b border-[#1E2A44] bg-[#111B2F] text-xs">
          <div className="flex items-center gap-2 border-r border-[#1E2A44] bg-[#0B1220] px-4 py-2.5 text-[#E2E8F0]">
            <FileCode2 className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
            format.ts
          </div>
          <div className="px-4 py-2.5 text-[#64748B]">Button.tsx</div>
        </div>
        <div className="grid sm:grid-cols-[180px_1fr]">
          <ul className="border-b border-[#1E2A44] p-4 font-mono text-xs leading-7 text-[#94A3B8] sm:border-b-0 sm:border-r">
            <li className="flex items-center gap-2 text-[#E2E8F0]"><FolderOpen className="h-3.5 w-3.5 text-[#FFB347]" aria-hidden="true" />src</li>
            <li className="flex items-center gap-2 pl-4"><Folder className="h-3.5 w-3.5 text-[#FFB347]" aria-hidden="true" />components</li>
            <li className="flex items-center gap-2 pl-8 text-[#64748B]"><FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />Button.tsx</li>
            <li className="flex items-center gap-2 pl-4"><FolderOpen className="h-3.5 w-3.5 text-[#FFB347]" aria-hidden="true" />utils</li>
            <li className="flex items-center gap-2 pl-8 text-[#22D3EE]"><FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />format.ts</li>
            <li className="flex items-center gap-2 pl-0"><FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />README.md</li>
          </ul>
          <pre className="overflow-x-auto p-5 font-mono text-xs leading-7 text-[#CBD5E1]">
            <code>
              <span className="text-[#C4B5FD]">export function</span> <span className="text-[#7DD3FC]">formatPrice</span>
              {'(value: number) {\n'}
              {'  return new '}
              <span className="text-[#7DD3FC]">Intl.NumberFormat</span>
              {"('vi-VN', {\n"}
              {"    style: 'currency',\n"}
              {"    currency: 'VND',\n"}
              {'  }).format(value);\n'}
              {'}'}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}

/** Minh họa nhập giọng nói: sóng âm và bản chuyển thành chữ. Các cột sóng chỉ trang trí. */
function ShowcaseVoice() {
  const bars = [30, 56, 40, 78, 52, 96, 62, 84, 44, 70, 36, 60, 90, 48, 66, 38, 74, 52, 28, 58];
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div className="order-2 lg:order-1">
        <div className="rounded-2xl border border-[#26324D] bg-[#0E1628] p-6 shadow-[0_30px_70px_-35px_rgba(0,0,0,0.9)]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EC4899]/20 text-[#F9A8D4] ring-1 ring-[#EC4899]/40">
              <Mic className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#E2E8F0]">Đang ghi âm</p>
              <p className="text-xs text-[#64748B]">Nói tự nhiên, nội dung sẽ hiện thành chữ</p>
            </div>
          </div>

          <div className="mt-6 flex h-24 items-end justify-center gap-1.5" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                className="w-1.5 origin-bottom rounded-full bg-gradient-to-t from-[#8B5CF6] to-[#22D3EE] animate-pulse motion-reduce:animate-none"
                style={{ height: `${h}%`, animationDelay: `${(i % 7) * 0.12}s`, animationDuration: '1.4s' }}
              />
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-[#1E2A44] bg-[#0B1220] p-4 text-sm leading-relaxed text-[#CBD5E1]">
            “Tóm tắt giúp mình các ý chính của cuộc họp sáng nay, rồi liệt kê việc cần làm cho từng người.”
          </div>
        </div>
      </div>

      <div className="order-1 lg:order-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#EC4899]">Giọng nói</p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>
          Nói thay vì gõ
        </h2>
        <p className="mt-5 leading-relaxed text-[#94A3B8]">
          Ghi âm và chuyển thành chữ ngay trong khung chat, tiện khi bạn đang bận tay hoặc không tiện gõ phím. Bạn vẫn có thể
          sửa lại nội dung trước khi gửi.
        </p>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-[#152039] bg-[#050A16]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <Image src="/brand/logo-full.png" alt="SONNESTRA" width={640} height={101} className="h-7 w-auto" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#64748B]">{BRAND.tagline}</p>
        </div>

        <div className="space-y-3 text-sm text-[#94A3B8]">
          <p className="font-semibold text-[#E2E8F0]">Liên hệ</p>
          <p className="flex items-start gap-2">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
            <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-white">{BRAND.supportEmail}</a>
          </p>
          <p className="flex items-start gap-2">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
            <a href={`tel:${BRAND.hotline.replace(/\s/g, '')}`} className="hover:text-white">{BRAND.hotline}</a>
          </p>
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
            <span>{BRAND.address}</span>
          </p>
        </div>

        <nav className="space-y-3 text-sm" aria-label="Liên kết chân trang">
          <p className="font-semibold text-[#E2E8F0]">Thông tin</p>
          <ul className="space-y-2 text-[#94A3B8]">
            <li><a href={`${SITE_URL}/terms`} className="hover:text-white">Điều khoản sử dụng</a></li>
            <li><a href={`${SITE_URL}/privacy`} className="hover:text-white">Chính sách bảo mật</a></li>
            <li><a href={`${SITE_URL}/refund`} className="hover:text-white">Chính sách hoàn tiền</a></li>
            <li><a href={SITE_URL} className="hover:text-white">Trang chính SONNESTRA</a></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-[#152039] px-4 py-5 text-center text-xs text-[#475569] sm:px-6">
        © {new Date().getFullYear()} {BRAND.companyName}. Bảo lưu mọi quyền.
      </div>
    </footer>
  );
}
