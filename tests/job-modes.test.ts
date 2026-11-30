import { check } from './assert.ts';
import { createJobForUser } from '../lib/jobs/create-job.ts';

// Các kiểm tra chế độ Pika/FLUX (VPS v29) chạy trước mọi thao tác DB, nên không cần Supabase.
const USER = '11111111-2222-3333-4444-555555555555';
const refs = (n: number) =>
  Array.from({ length: n }, (_, i) => `${USER}/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeee${String(i + 10)}.png`);
const base = { prompt: 'Mô tả video hợp lệ dài hơn 10 ký tự', duration: '5s', aspectRatio: '9:16', resolution: '720p' };

async function expectRejected(label: string, body: Record<string, unknown>) {
  const out = await createJobForUser(USER, { ...base, ...body });
  check(!out.ok && out.status === 400, `${label} should be rejected with 400`);
}

export async function runJobModeTests() {
  console.log('\n--- Job modes (Pika / FLUX) ---');

  // Pika
  await expectRejected('Pika text with image', { service: 'pika', pikaMode: 'text', referenceImages: refs(1) });
  await expectRejected('Pika first_frame without image', { service: 'pika', pikaMode: 'first_frame', referenceImages: [] });
  await expectRejected('Pika reference without image', { service: 'pika', pikaMode: 'reference', referenceImages: [] });
  await expectRejected('pikaMode on non-Pika service', { service: 'wan', pikaMode: 'text' });
  await expectRejected('Wan with 4 images', { service: 'wan', referenceImages: refs(4) });
  await expectRejected('Pika reference with 10 images', { service: 'pika', pikaMode: 'reference', referenceImages: refs(10) });

  // FLUX
  await expectRejected('FLUX text with image', { kind: 'image', imageService: 'flux', imageMode: 'text', referenceImages: refs(1) });
  await expectRejected('FLUX reference without image', { kind: 'image', imageService: 'flux', imageMode: 'reference', referenceImages: [] });
  await expectRejected('Qwen reference', { kind: 'image', imageService: 'qwen', imageMode: 'reference', referenceImages: refs(1) });
  await expectRejected('Image with 4 images', { kind: 'image', imageService: 'flux', referenceImages: refs(4) });
}
