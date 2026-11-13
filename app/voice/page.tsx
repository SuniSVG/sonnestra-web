import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import VoiceStudio from '@/components/voice/VoiceStudio';

export const metadata: Metadata = {
  title: 'Giọng đọc tiếng Việt',
  description: 'Tạo giọng đọc tiếng Việt VieNeu-TTS ngay trên trình duyệt và tải về file WAV.',
};

export default function VoicePage() {
  return (
    <>
      <Navbar />
      <VoiceStudio />
    </>
  );
}
