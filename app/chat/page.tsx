import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from '@/components/i18n/LocalizedLink';
import { pageSeo } from '@/lib/seo/pages';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('chat', await getLocale());
}

const COPY = {
  vi: {
    eyebrow: 'Artes 1.0 · SONNESTRA',
    intro: 'Trợ lý AI của SONNESTRA để trò chuyện, viết và sửa mã nguồn, xử lý văn bản hằng ngày.',
    open: 'Mở Artes Chat',
    video: 'Tạo video AI',
    features: [
      { title: 'Trò chuyện tự nhiên', desc: 'Hỏi đáp, viết lách, lên ý tưởng và giải thích kiến thức với câu trả lời rõ ràng, sát ngữ cảnh.' },
      { title: 'Viết và sửa mã nguồn', desc: 'Các file trong câu trả lời được gom thành cây thư mục. Xem từng file, tải xuống hoặc nhờ AI sửa đúng phần cần thay đổi.' },
      { title: 'Nhập bằng giọng nói', desc: 'Ghi âm và chuyển thành chữ ngay trong khung chat, tiện khi bạn không tiện gõ phím.' },
      { title: 'Lưu lịch sử hội thoại', desc: 'Mọi cuộc trò chuyện được lưu lại. Tìm kiếm, ghim hoặc đổi tên để quay lại bất cứ lúc nào.' },
    ],
  },
  en: {
    eyebrow: 'Artes 1.0 · SONNESTRA',
    intro: 'SONNESTRA\'s AI assistant for conversation, writing, code editing and everyday text work.',
    open: 'Open Artes Chat',
    video: 'Create AI video',
    features: [
      { title: 'Natural conversation', desc: 'Ask questions, write, brainstorm and get clear explanations with answers that fit your context.' },
      { title: 'Write and edit code', desc: 'Files in each reply are grouped into a folder tree. View any file, download it, or ask the AI to edit the part you need changed.' },
      { title: 'Voice input', desc: 'Record your voice and turn it into text right in the chat, handy when typing is inconvenient.' },
      { title: 'Saved chat history', desc: 'Every conversation is kept. Search, pin or rename chats to return to them any time.' },
    ],
  },
  zh: {
    eyebrow: 'Artes 1.0 · SONNESTRA',
    intro: 'SONNESTRA 的 AI 助手，用于对话、写作、代码编辑和日常文本处理。',
    open: '打开 Artes Chat',
    video: '创建 AI 视频',
    features: [
      { title: '自然对话', desc: '提问、写作、头脑风暴并获得清晰解释，回答贴合你的语境。' },
      { title: '编写与编辑代码', desc: '回复中的文件会整理为目录树。可查看任意文件、下载，或让 AI 修改你需要调整的部分。' },
      { title: '语音输入', desc: '录音并直接在聊天框中转为文字，打字不便时尤其方便。' },
      { title: '保存聊天记录', desc: '每段对话都会保存。可搜索、置顶或重命名，随时回到之前的聊天。' },
    ],
  },
};

/** Trang giới thiệu Artes Chat, đủ ba ngôn ngữ. Bản dùng thật nằm ở /chat/app (cần đăng nhập). */
export default async function ChatLandingPage() {
  const c = pick(await getLocale(), COPY);
  return (
    <div className="min-h-screen bg-[#050A1A] text-[#F8FAFC]">
      <Navbar />
      <main>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-16 text-center">
          <p className="text-xs font-semibold tracking-widest uppercase text-[#C084FC]">{c.eyebrow}</p>
          <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold leading-tight">Artes Chat</h1>
          <p className="mt-5 text-[#94A3B8] text-base sm:text-lg max-w-2xl mx-auto">{c.intro}</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/chat/app" className="btn-glow inline-flex items-center justify-center px-8 py-3.5 rounded-full font-bold text-base">
              {c.open}
            </Link>
            <Link
              href="/create"
              className="inline-flex items-center justify-center px-8 py-3.5 rounded-full font-semibold border border-[#1E293B] text-[#E2E8F0] hover:border-[#8B5CF6] transition-colors"
            >
              {c.video}
            </Link>
          </div>
        </section>
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-24 grid gap-5 sm:grid-cols-2">
          {c.features.map((f) => (
            <article key={f.title} className="surface p-6">
              <h2 className="text-lg font-bold text-[#F8FAFC]">{f.title}</h2>
              <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">{f.desc}</p>
            </article>
          ))}
        </section>
      </main>
      <Footer />
    </div>
  );
}
