import { check } from './assert.ts';
import {
  createJobSchema,
  createOrderSchema,
  sepayWebhookSchema,
  adjustCreditsSchema,
} from '../lib/validations/api.ts';

export function runValidationTests() {
  console.log('\n--- 1. Testing Zod Schemas ---');

  // Test 1: createOrderSchema
  const validOrder = createOrderSchema.safeParse({ packId: 'member_creator' });
  check(validOrder.success, 'Valid order packId should succeed');

  const invalidOrder = createOrderSchema.safeParse({ packId: 'pack_non_existent' });
  check(!invalidOrder.success, 'Invalid packId should fail validation');
  console.log('✓ createOrderSchema passed');

  // Test 2: createJobSchema
  const validJob = createJobSchema.safeParse({
    prompt: 'Mô tả video quảng cáo serum hoa cúc 4K chất lượng cao',
    duration: '5s',
    aspectRatio: '9:16',
    resolution: '1080p',
    style: 'cinematic',
    referenceImages: ['11111111-2222-3333-4444-555555555555/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.png'],
  });
  check(validJob.success, 'Valid job schema should succeed');

  const shortPromptJob = createJobSchema.safeParse({
    prompt: 'ngắn', // < 10 chars
    duration: '5s',
  });
  check(!shortPromptJob.success, 'Short prompt (< 10 chars) should fail');

  // Schema cho phép tối đa 9 ảnh (Pika Reference); giới hạn theo loại nằm trong create-job
  const ref = (n: number) =>
    Array.from({ length: n }, (_, i) =>
      `11111111-2222-3333-4444-555555555555/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeee${String(i + 10)}.png`
    );
  const nineImages = createJobSchema.safeParse({
    prompt: 'Mô tả video hợp lệ dài hơn 10 ký tự',
    referenceImages: ref(9),
  });
  check(nineImages.success, 'Nine images should pass schema (Pika Reference)');
  const tooManyImages = createJobSchema.safeParse({
    prompt: 'Mô tả video hợp lệ dài hơn 10 ký tự',
    referenceImages: ref(10), // 10 > max 9
  });
  check(!tooManyImages.success, 'More than 9 images should fail');
  const badPikaMode = createJobSchema.safeParse({
    prompt: 'Mô tả video hợp lệ dài hơn 10 ký tự',
    pikaMode: 'nope',
  });
  check(!badPikaMode.success, 'Unknown pikaMode should fail');
  console.log('✓ createJobSchema passed');

  // Test 3: sepayWebhookSchema
  const validSepay = sepayWebhookSchema.safeParse({
    id: 10099,
    content: 'Thanh toan don hang SN102938',
    transferAmount: 260000,
    gateway: 'MBBank',
  });
  check(validSepay.success, 'Valid SePay webhook payload should pass');

  const emptyContentSepay = sepayWebhookSchema.safeParse({
    id: 10099,
    content: '',
    transferAmount: 260000,
  });
  check(!emptyContentSepay.success, 'Empty content should fail');
  console.log('✓ sepayWebhookSchema passed');

  // Test 4: adjustCreditsSchema
  const validAdjust = adjustCreditsSchema.safeParse({
    userId: 'usr_01',
    delta: 50,
    reason: 'Bù lỗi hệ thống GPU',
  });
  check(validAdjust.success, 'Valid adjust credit schema should pass');

  const zeroDeltaAdjust = adjustCreditsSchema.safeParse({
    userId: 'usr_01',
    delta: 0,
    reason: 'Lý do hợp lệ dài hơn 5 ký tự',
  });
  check(!zeroDeltaAdjust.success, 'Delta of 0 should fail');
  console.log('✓ adjustCreditsSchema passed');

  // imageSize: chỉ nhận 'hd' (ảnh trung gian của flow desktop), bỏ trống thì giữ mặc định của VPS
  const hdImage = createJobSchema.safeParse({ kind: 'image', prompt: 'a woman in a cafe, soft light', imageSize: 'hd' });
  check(hdImage.success && hdImage.data.imageSize === 'hd', 'imageSize hd should be accepted');
  const noSizeImage = createJobSchema.safeParse({ kind: 'image', prompt: 'a woman in a cafe, soft light' });
  check(noSizeImage.success && noSizeImage.data.imageSize === undefined, 'imageSize defaults to undefined');
  const badSizeImage = createJobSchema.safeParse({ kind: 'image', prompt: 'a woman in a cafe, soft light', imageSize: '8k' });
  check(!badSizeImage.success, 'imageSize other than hd should fail');
  console.log('✓ imageSize passed');

  console.log('All Zod Validation tests passed!\n');
}
