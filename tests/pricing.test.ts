import { CREDIT_PACKS, TOKENS_PER_5S_VIDEO, VND_PER_TOKEN, billingResolution, videoCreditCost, providerLabel, hasFixedResolution, imageCreditCost, imageProviderLabel, lookbookGraphCreditCost } from '../config/pricing.ts';

export function runPricingTests() {
  console.log('\n--- 4. Testing Service-aware Pricing ---');

  // Pika luôn tính như 720p, dù người dùng chọn 1080p
  const pikaCheap = videoCreditCost('pika', '5s', '1080p');
  const pika720 = videoCreditCost('pika', '5s', '720p');
  if (pikaCheap !== pika720) throw new Error(`Pika 1080p (${pikaCheap}) phải bằng Pika 720p (${pika720})`);
  if (billingResolution('pika', '1080p') !== '720p') throw new Error('billingResolution(pika,1080p) phải là 720p');
  console.log('✓ Pika không tính phí theo 1080p');

  // Wan giữ nguyên độ phân giải đã chọn
  if (videoCreditCost('wan', '5s', '1080p') !== 15) throw new Error('Wan 5s 1080p phải là 15 credit');
  if (videoCreditCost('wan', '5s', '720p') !== 10) throw new Error('Wan 5s 720p phải là 10 credit');
  console.log('✓ Wan giữ nguyên giá theo độ phân giải');

  // Pika 15 giây: 3 đoạn 5 giây, cùng số credit với Wan 15 giây 720p
  if (videoCreditCost('pika', '15s', '1080p') !== 30) throw new Error('Pika 15s phải là 30 credit');
  console.log('✓ Pika 15 giây tính đúng số đoạn');

  // LTX được tính như 720p, khóa độ phân giải
  if (videoCreditCost('ltx', '5s', '1080p') !== 10) throw new Error('LTX 5s phải là 10 credit');
  if (!hasFixedResolution('ltx') || !hasFixedResolution('pika') || hasFixedResolution('wan')) {
    throw new Error('Chỉ Wan được chọn độ phân giải');
  }
  console.log('✓ LTX tính như 720p, Wan là dịch vụ duy nhất chọn độ phân giải');

  if (providerLabel('pika') !== 'pika-h3-flex' || providerLabel('wan') !== 'wan2.2' || providerLabel('ltx') !== 'ltx-2.3-10eros') {
    throw new Error('Nhãn provider không đúng');
  }
  console.log('✓ Nhãn provider đúng theo dịch vụ');

  // Ảnh: giá cố định và nhãn riêng
  if (imageCreditCost() !== 1) throw new Error('Giá ảnh phải là 1 token');
  if (lookbookGraphCreditCost(4) !== 4) throw new Error('Lookbook 4 ảnh phải là 4 token');
  if (imageProviderLabel() !== 'flux-3-klein') throw new Error('Nhãn provider ảnh không đúng');
  console.log('✓ Ảnh: giá và nhãn provider');

  // Giá bán: 1 token = 200đ nên video 5s 720p (10 token) = 2.000đ
  if (TOKENS_PER_5S_VIDEO * VND_PER_TOKEN !== 2000) throw new Error('Video 5s phải là 2.000đ');
  if (videoCreditCost('wan', '5s', '720p') !== TOKENS_PER_5S_VIDEO) throw new Error('Video 5s phải là 10 token');
  for (const pack of CREDIT_PACKS) {
    if (pack.priceVnd !== pack.credits * VND_PER_TOKEN) {
      throw new Error(`Gói ${pack.id}: ${pack.priceVnd}đ không khớp ${pack.credits} token × ${VND_PER_TOKEN}đ`);
    }
  }
  console.log('✓ Giá gói khớp tỉ giá 200đ/token, video 5s = 2.000đ');
}
