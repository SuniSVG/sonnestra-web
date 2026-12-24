import type { TranslatorProviderId } from '@/lib/localsub/types';
import type { SubtitleTranslatorProvider } from './types';
import {
  transformersOpusTranslator,
  transformersNllbTranslator,
} from './transformers-translator';
import { chromeBuiltinTranslator } from './chrome-translator';
import { myMemoryTranslator } from './mymemory-translator';
import { libreTranslateProvider } from './libretranslate-translator';
import { qwenOmniTranslator } from './qwen-omni-translator';

export const noOpTranslator: SubtitleTranslatorProvider = {
  id: 'none',
  name: 'Không dịch (Chỉ giữ phụ đề gốc)',
  shortLabel: 'Không dịch',
  description:
    'Chỉ chạy nhận dạng giọng nói Whisper và xuất phụ đề theo ngôn ngữ gốc.',
  modeLabel: 'Chỉ nhận dạng STT',
  isOffline: true,
  async isAvailable() {
    return true;
  },
  async translateBatch(texts) {
    return [...texts];
  },
};

export const TRANSLATOR_PROVIDERS: SubtitleTranslatorProvider[] = [
  qwenOmniTranslator,
  transformersOpusTranslator,
  transformersNllbTranslator,
  chromeBuiltinTranslator,
  myMemoryTranslator,
  libreTranslateProvider,
  noOpTranslator,
];

export function getTranslatorProvider(
  id: TranslatorProviderId
): SubtitleTranslatorProvider {
  return (
    TRANSLATOR_PROVIDERS.find((p) => p.id === id) ?? qwenOmniTranslator
  );
}
