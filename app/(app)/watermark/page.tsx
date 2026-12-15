import GeminiWatermarkRemover from '@/components/tools/GeminiWatermarkRemover';
import { getLocale } from '@/lib/i18n/server';

/** Xóa logo sao Gemini khỏi ảnh. Chạy hoàn toàn trên trình duyệt, không cần đăng nhập hay credit. */
export default async function WatermarkPage() {
  const en = (await getLocale()) !== 'vi';
  return (
    <div className="min-h-full">
      <header className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
          {en ? 'Gemini Logo Remover' : 'Xóa logo Gemini'}
        </h1>
        <p className="mt-2 text-[#CBD5E1] max-w-2xl text-sm sm:text-base">
          {en
            ? 'Remove the Gemini sparkle watermark from AI images and videos. Runs on your device, no upload.'
            : 'Xóa logo ngôi sao của Gemini khỏi ảnh và video AI. Xử lý trên máy bạn, không tải file lên.'}
        </p>
      </header>
      <GeminiWatermarkRemover />
    </div>
  );
}
