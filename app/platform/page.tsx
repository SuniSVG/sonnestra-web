import type { Metadata } from 'next';
import { Film, Camera, Mic, Music, Languages, MessageSquare, Plug, Download, ArrowRight, Check } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { siteOrigin } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: `SONNESTRA Platform - Video, giọng đọc, nhạc và MCP cho AI`,
  description:
    'SONNESTRA Platform: tạo video AI, giọng đọc VieNeu tiếng Việt, nhạc MiniMax, ảnh, quảng cáo ngắn và tích hợp MCP cho Antigravity.',
};

const TOOLS = [
  { icon: Film, title: 'Tạo video AI', desc: 'Biến mô tả và ảnh tham chiếu thành video ngắn chuẩn điện ảnh.', path: '/create' },
  { icon: Camera, title: 'Ảnh & nhân vật', desc: 'Ảnh, lookbook và nhân vật nhất quán cho thương hiệu của bạn.', path: '/image' },
  { icon: Mic, title: 'Giọng đọc VieNeu', desc: 'Lồng tiếng tiếng Việt tự nhiên, chọn từ 25 giọng, xuất WAV.', path: '/voice' },
  { icon: Music, title: 'Tạo nhạc', desc: 'Nhạc nền hoặc bài hát theo mô tả, có lời hoặc không lời, xuất mp3/wav.', path: '/music' },
  { icon: Languages, title: 'Dịch & phụ đề', desc: 'Dịch và gắn phụ đề cho video, sẵn sàng đăng đa ngôn ngữ.', path: '/translate' },
  { icon: MessageSquare, title: 'Mô phỏng hội thoại', desc: 'Dựng đoạn chat mô phỏng cho nội dung kể chuyện và quảng cáo.', path: '/simulate/zalo' },
];

const STEPS = [
  { n: '01', title: 'Mô tả ý tưởng', desc: 'Viết bằng tiếng Việt hoặc tiếng Anh. Thêm ảnh tham chiếu nếu cần.' },
  { n: '02', title: 'Chọn công cụ', desc: 'Video, giọng đọc, nhạc hoặc ảnh. Mỗi loại có thông số riêng.' },
  { n: '03', title: 'Nhận kết quả', desc: 'Xem trực tiếp, tải về máy hoặc gọi qua API và MCP.' },
];

const INTEGRATIONS = [
  'Trang web: làm việc trực tiếp trên sonnestra.io.vn',
  'API v1: tích hợp vào hệ thống của bạn bằng API Key',
  'MCP cho Antigravity: gọi video, giọng đọc và nhạc ngay trong chat',
];

export default function PlatformPage() {
  const base = siteOrigin();

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <header className="border-b border-[#26324D] sticky top-0 z-10 bg-[#0B1220]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href={base} className="flex items-center gap-2 font-bold tracking-wide">
            <span className="w-8 h-8 rounded-lg bg-[#1A2540] text-[#FF9F1C] flex items-center justify-center">
              <Film className="w-4 h-4" />
            </span>
            <span>{BRAND.name}</span>
          </a>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-[#94A3B8]">
            <a href="#tinh-nang" className="hover:text-[#F8FAFC]">Tính năng</a>
            <a href="#tich-hop" className="hover:text-[#F8FAFC]">Tích hợp</a>
            <a href={`${base}/pricing`} className="hover:text-[#F8FAFC]">Bảng giá</a>
          </nav>
          <a href={base} className="inline-flex items-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-4 py-2 rounded-full font-bold text-sm">
            Vào ứng dụng
          </a>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 pt-20 pb-20 text-center">
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-[#FF9F1C] border border-[#26324D] bg-[#121B2E] rounded-full px-3 py-1">
            Platform
          </span>
          <h1 className="mt-6 text-4xl md:text-6xl font-extrabold leading-[1.1]">
            Video, giọng đọc và nhạc AI<br className="hidden md:block" /> cho người làm nội dung Việt Nam
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-[#94A3B8] text-base md:text-lg">
            {BRAND.tagline}. Dùng trên web, qua API, hoặc ngay trong chat Antigravity bằng MCP.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href={base} className="inline-flex items-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-6 py-3 rounded-full font-bold text-sm transition-colors">
              Bắt đầu miễn phí
              <ArrowRight className="w-4 h-4" />
            </a>
            <a href={`${base}/mcp`} className="inline-flex items-center gap-2 border border-[#26324D] hover:border-[#FF9F1C] px-6 py-3 rounded-full font-semibold text-sm transition-colors">
              <Plug className="w-4 h-4" /> Tích hợp MCP
            </a>
          </div>
          <p className="mt-4 text-xs text-[#94A3B8]">Tính phí theo credit, nạp qua chuyển khoản, không phí duy trì.</p>
        </section>

        <section id="tinh-nang" className="max-w-6xl mx-auto px-4 pb-20">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold">Một nền tảng cho cả quy trình</h2>
            <p className="mt-3 text-[#94A3B8]">Từ ý tưởng, đến giọng đọc, nhạc và video hoàn chỉnh.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map(({ icon: Icon, title, desc, path }) => (
              <a key={title} href={`${base}${path}`} className="group bg-[#121B2E] border border-[#26324D] hover:border-[#FF9F1C] rounded-2xl p-6 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-[#1A2540] text-[#FF9F1C] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-bold text-lg">{title}</h3>
                <p className="mt-2 text-sm text-[#94A3B8]">{desc}</p>
              </a>
            ))}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 pb-20">
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6">
                <span className="text-[#FF9F1C] font-mono text-sm">{s.n}</span>
                <h3 className="mt-3 font-bold text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-[#94A3B8]">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="tich-hop" className="max-w-6xl mx-auto px-4 pb-20">
          <div className="bg-[#121B2E] border border-[#26324D] rounded-3xl p-8 md:p-12 grid gap-10 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="text-3xl font-bold">Dùng SONNESTRA trong Antigravity</h2>
              <p className="mt-4 text-[#94A3B8]">
                Bộ MCP cài trên máy bạn, dùng API Key riêng. Gọi tạo video, giọng đọc VieNeu và nhạc từ chat, rồi nhận file về máy.
              </p>
              <ul className="mt-6 space-y-3">
                {INTEGRATIONS.map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-[#CBD5E1]">
                    <Check className="w-4 h-4 text-[#FF9F1C] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <a href="/downloads/sonnestra-antigravity-mcp.zip" download className="inline-flex items-center justify-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-5 py-3 rounded-full font-bold text-sm">
                  <Download className="w-4 h-4" /> Tải bộ cài MCP
                </a>
                <a href={`${base}/mcp`} className="inline-flex items-center justify-center gap-2 border border-[#26324D] hover:border-[#FF9F1C] px-5 py-3 rounded-full font-semibold text-sm">
                  Xem hướng dẫn cài đặt
                </a>
              </div>
            </div>
            <pre className="bg-[#0B1220] border border-[#26324D] rounded-2xl p-5 text-xs text-[#CBD5E1] overflow-x-auto">
{`"sonnestra_voice": {
  "command": ".venv\\\\Scripts\\\\python.exe",
  "args": ["sonnestra_voice_mcp.py"],
  "timeoutSeconds": 900
},
"sonnestra_music": {
  "command": ".venv\\\\Scripts\\\\python.exe",
  "args": ["sonnestra_music_mcp.py"],
  "timeoutSeconds": 2400
}`}
            </pre>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#26324D]">
        <div className="max-w-6xl mx-auto px-4 py-8 text-xs text-[#94A3B8] flex flex-col md:flex-row md:justify-between gap-3">
          <div>
            <p className="font-semibold text-[#F8FAFC]">{BRAND.companyName}</p>
            <p>{BRAND.address}</p>
          </div>
          <div className="flex flex-col md:items-end gap-1">
            <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-[#F8FAFC]">{BRAND.supportEmail}</a>
            <div className="flex gap-4">
              <a href={`${base}/mcp`} className="hover:text-[#F8FAFC]">Tích hợp MCP</a>
              <a href={`${base}/terms`} className="hover:text-[#F8FAFC]">Điều khoản</a>
              <a href={`${base}/privacy`} className="hover:text-[#F8FAFC]">Quyền riêng tư</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
