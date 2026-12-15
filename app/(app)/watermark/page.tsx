import GeminiWatermarkRemover from '@/components/tools/GeminiWatermarkRemover';
import { getLocale } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

/** Xóa logo sao Gemini khỏi ảnh. Chạy hoàn toàn trên trình duyệt, không cần đăng nhập hay credit. */
export default async function WatermarkPage() {
  const locale = await getLocale();
  return (
    <div className="min-h-full">
      <header className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
          {pick(locale, { en: 'Gemini Logo Remover', vi: 'Xóa logo Gemini' })}
        </h1>
        <p className="mt-2 text-[#CBD5E1] max-w-2xl text-sm sm:text-base">
          {pick(locale, { en: 'Remove the Gemini sparkle watermark from AI images and videos. Runs on your device, no upload.', vi: 'Xóa logo ngôi sao của Gemini khỏi ảnh và video AI. Xử lý trên máy bạn, không tải file lên.' })}
        </p>
      </header>
      <GeminiWatermarkRemover />
    </div>
  );
}
