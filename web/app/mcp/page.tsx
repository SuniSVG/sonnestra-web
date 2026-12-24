import type { Metadata } from 'next';
import { pageSeo } from '@/lib/seo/pages';
import { getLocale } from '@/lib/i18n/server';
import { Download, Plug, KeyRound, Film, Image as ImageIcon, Mic, Music, Shield } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('mcp', await getLocale());
}

const TOOLS = [
  { icon: Film, server: 'sonnestra', items: 'sonnestra_create_and_download (tạo video, chờ, tải MP4)' },
  { icon: ImageIcon, server: 'sonnestra_image', items: 'sonnestra_create_and_download_image (FLUX 3 Klein, MiniMax H3 Image, Qwen-Image 2.1; mô tả tối đa 3000 ký tự)' },
  { icon: Plug, server: 'sonnestra_pika_audio', items: 'sonnestra_create_video_with_audio (Pika H3 Flex, có ảnh tham chiếu)' },
  { icon: Mic, server: 'sonnestra_voice', items: 'sonnestra_create_and_download_voice (giọng VieNeu, tải WAV)' },
  { icon: Music, server: 'sonnestra_music', items: 'sonnestra_create_and_download_music (nhạc Artes 1.0 Music, tải mp3/wav)' },
];

const STEPS = [
  'Tải bộ cài đặt và giải nén vào Desktop.',
  'Cài Python 3.11 64-bit, tạo môi trường .venv và cài requirements.txt (xem hướng dẫn trong bộ cài).',
  'Tạo API Key trong Sonnestra → Cài đặt → API key, rồi điền vào file .env cạnh sonnestra.py.',
  'Chạy python sonnestra.py test để kiểm tra kết nối.',
  'Mở Antigravity → Customizations → Installed → MCP Servers → Copy Config File Path, rồi thêm các mục trong mcp_config.example.json (thay TEN_TAI_KHOAN_WINDOWS).',
  'Khởi động lại server trong Antigravity và gọi thử sonnestra_test_connection. Lệnh này không tốn credit.',
];

export default function McpPage() {
  const base = siteOrigin();
  const zip = '/downloads/sonnestra-antigravity-mcp.zip';
  const guide = '/downloads/huong-dan-cai-dat-sonnestra-mcp-antigravity.docx';

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC]">
      <header className="border-b border-[#26324D]">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href={base} className="font-bold tracking-wide">{BRAND.name}</a>
          <a href={`${base}/create`} className="text-sm text-[#94A3B8] hover:text-[#F8FAFC]">Vào ứng dụng</a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-16 space-y-16">
        <section>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#FF9F1C]">MCP cho Antigravity</span>
          <h1 className="mt-4 text-3xl md:text-5xl font-extrabold leading-tight">
            Tạo video, giọng đọc và nhạc SONNESTRA ngay trong chat Antigravity
          </h1>
          <p className="mt-5 max-w-2xl text-[#94A3B8]">
            Bộ MCP chạy trên máy bạn và gọi SONNESTRA bằng API Key riêng của bạn. Credit trừ vào tài khoản của bạn, và file kết quả được lưu về máy.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <a href={zip} download className="inline-flex items-center justify-center gap-2 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-6 py-3 rounded-full font-bold text-sm">
              <Download className="w-4 h-4" /> Tải bộ cài đặt (.zip)
            </a>
            <a href={guide} download className="inline-flex items-center justify-center gap-2 border border-[#26324D] hover:border-[#FF9F1C] px-6 py-3 rounded-full font-semibold text-sm">
              <Download className="w-4 h-4" /> Tải hướng dẫn (.docx)
            </a>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-6">Bốn MCP server trong bộ cài</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {TOOLS.map(({ icon: Icon, server, items }) => (
              <div key={server} className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6">
                <Icon className="w-5 h-5 text-[#FF9F1C]" />
                <p className="mt-3 font-mono text-sm text-[#F8FAFC]">{server}</p>
                <p className="mt-2 text-sm text-[#94A3B8]">{items}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-6">Cài đặt trong 6 bước</h2>
          <ol className="space-y-3">
            {STEPS.map((step, i) => (
              <li key={step} className="flex gap-4 bg-[#121B2E] border border-[#26324D] rounded-xl p-4">
                <span className="shrink-0 w-7 h-7 rounded-full bg-[#1A2540] text-[#FF9F1C] font-bold text-sm flex items-center justify-center">{i + 1}</span>
                <span className="text-sm text-[#CBD5E1] pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6">
            <KeyRound className="w-5 h-5 text-[#FF9F1C]" />
            <h3 className="mt-3 font-bold">API Key là của riêng bạn</h3>
            <p className="mt-2 text-sm text-[#94A3B8]">Không chia sẻ file .env, không dán API Key vào chat và không dùng chung thư mục .venv với người khác.</p>
          </div>
          <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6">
            <Shield className="w-5 h-5 text-[#FF9F1C]" />
            <h3 className="mt-3 font-bold">Tool tạo job không tự thử lại</h3>
            <p className="mt-2 text-sm text-[#94A3B8]">Mỗi lần gọi tạo đúng một job, để tránh trừ credit hai lần khi mạng lỗi. Nếu timeout, hãy kiểm tra Job ID trước.</p>
          </div>
        </section>

        <section className="text-sm text-[#94A3B8]">
          <p>
            Cần hỗ trợ? Gửi email tới <a className="text-[#FF9F1C]" href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>. Không gửi API Key hay file .env cho bất kỳ ai, kể cả đội hỗ trợ.
          </p>
        </section>
      </main>
    </div>
  );
}
