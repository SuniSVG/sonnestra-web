import { check } from './assert.ts';
import { translateTokenCost, TRANSLATE_MAX_SECONDS } from '../config/pricing.ts';
import { translateDebitSchema } from '../lib/translation/service.ts';

export function runTranslationPricingTests() {
  console.log('\n--- Testing Video Translation Pricing (0.05 token/giây) ---');

  check(translateTokenCost(1) === 1, '1 giây phải tối thiểu 1 token');
  check(translateTokenCost(20) === 1, '20 giây = 1 token');
  check(translateTokenCost(21) === 2, '21 giây làm tròn lên = 2 token');
  check(translateTokenCost(60) === 3, '60 giây = 3 token');
  check(translateTokenCost(100) === 5, '100 giây = 5 token');
  check(translateTokenCost(600) === 30, '10 phút = 30 token');
  check(translateTokenCost(TRANSLATE_MAX_SECONDS) === 180, '60 phút = 180 token');
  check(translateTokenCost(59.2) === translateTokenCost(60), 'Phần lẻ giây được làm tròn lên');
  console.log('✓ Chi phí 0.05 token/giây đúng, làm tròn lên, tối thiểu 1 token');

  let threw = '';
  try { translateTokenCost(0); } catch (e) { threw = (e as Error).message; }
  check(threw === 'INVALID_DURATION', 'Thời lượng 0 phải bị từ chối');
  threw = '';
  try { translateTokenCost(TRANSLATE_MAX_SECONDS + 1); } catch (e) { threw = (e as Error).message; }
  check(threw === 'DURATION_TOO_LONG', 'Video quá 60 phút phải bị từ chối');
  console.log('✓ Thời lượng không hợp lệ bị từ chối');

  // Đầu vào API: cùng ngôn ngữ, thời lượng sai, mã ngôn ngữ lạ đều bị từ chối
  const ok = translateDebitSchema.safeParse({ durationSeconds: 60, sourceLang: 'en', targetLang: 'vi', fileName: 'a.mp4' });
  check(ok.success, 'Đầu vào hợp lệ phải qua kiểm tra');
  check(!translateDebitSchema.safeParse({ durationSeconds: 60, sourceLang: 'vi', targetLang: 'VI' }).success, 'Cùng ngôn ngữ phải bị từ chối (không phân biệt hoa thường)');
  check(!translateDebitSchema.safeParse({ durationSeconds: 0, sourceLang: 'en', targetLang: 'vi' }).success, 'Thời lượng 0 phải bị từ chối');
  check(!translateDebitSchema.safeParse({ durationSeconds: 60, sourceLang: 'en; drop', targetLang: 'vi' }).success, 'Mã ngôn ngữ lạ phải bị từ chối');
  check(!translateDebitSchema.safeParse({ durationSeconds: TRANSLATE_MAX_SECONDS + 1, sourceLang: 'en', targetLang: 'vi' }).success, 'Quá giới hạn thời lượng phải bị từ chối');
  console.log('✓ Đầu vào API được kiểm tra chặt');
}
