import {
  createJobSchema,
  createOrderSchema,
  sepayWebhookSchema,
  adjustCreditsSchema,
} from '../lib/validations/api.ts';

export function runValidationTests() {
  console.log('\n--- 1. Testing Zod Schemas ---');

  // Test 1: createOrderSchema
  const validOrder = createOrderSchema.safeParse({ packId: 'pack_creator' });
  console.assert(validOrder.success, 'Valid order packId should succeed');

  const invalidOrder = createOrderSchema.safeParse({ packId: 'pack_non_existent' });
  console.assert(!invalidOrder.success, 'Invalid packId should fail validation');
  console.log('✓ createOrderSchema passed');

  // Test 2: createJobSchema
  const validJob = createJobSchema.safeParse({
    prompt: 'Mô tả video quảng cáo serum hoa cúc 4K chất lượng cao',
    duration: '5s',
    aspectRatio: '9:16',
    resolution: '1080p',
    style: 'cinematic',
    referenceImages: ['https://example.com/img1.png'],
  });
  console.assert(validJob.success, 'Valid job schema should succeed');

  const shortPromptJob = createJobSchema.safeParse({
    prompt: 'ngắn', // < 10 chars
    duration: '5s',
  });
  console.assert(!shortPromptJob.success, 'Short prompt (< 10 chars) should fail');

  const tooManyImages = createJobSchema.safeParse({
    prompt: 'Mô tả video hợp lệ dài hơn 10 ký tự',
    referenceImages: [
      'https://example.com/1.png',
      'https://example.com/2.png',
      'https://example.com/3.png',
      'https://example.com/4.png', // 4 images > max 3
    ],
  });
  console.assert(!tooManyImages.success, 'More than 3 images should fail');
  console.log('✓ createJobSchema passed');

  // Test 3: sepayWebhookSchema
  const validSepay = sepayWebhookSchema.safeParse({
    id: 10099,
    content: 'Thanh toan don hang SN102938',
    transferAmount: 260000,
    gateway: 'MBBank',
  });
  console.assert(validSepay.success, 'Valid SePay webhook payload should pass');

  const emptyContentSepay = sepayWebhookSchema.safeParse({
    id: 10099,
    content: '',
    transferAmount: 260000,
  });
  console.assert(!emptyContentSepay.success, 'Empty content should fail');
  console.log('✓ sepayWebhookSchema passed');

  // Test 4: adjustCreditsSchema
  const validAdjust = adjustCreditsSchema.safeParse({
    userId: 'usr_01',
    delta: 50,
    reason: 'Bù lỗi hệ thống GPU',
  });
  console.assert(validAdjust.success, 'Valid adjust credit schema should pass');

  const zeroDeltaAdjust = adjustCreditsSchema.safeParse({
    userId: 'usr_01',
    delta: 0,
    reason: 'Lý do hợp lệ dài hơn 5 ký tự',
  });
  console.assert(!zeroDeltaAdjust.success, 'Delta of 0 should fail');
  console.log('✓ adjustCreditsSchema passed');

  console.log('All Zod Validation tests passed!\n');
}
