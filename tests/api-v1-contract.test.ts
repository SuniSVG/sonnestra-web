import { check } from './assert.ts';
import { presentJob } from '../lib/api-v1/present.ts';
import { OPENAPI_SPEC } from '../lib/api-v1/openapi.ts';
import type { VideoJob } from '../lib/types/index.ts';

function job(over: Partial<VideoJob> = {}): VideoJob {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    user_id: 'u',
    status: 'done',
    kind: 'video',
    prompt: 'cảnh biển',
    options: { duration: '5s', aspectRatio: '9:16', resolution: '720p', style: 'x', pipeline: 'text_to_video', referenceImages: [] } as VideoJob['options'],
    credit_cost: 5,
    provider: 'pika',
    attempts: 1,
    output_key: 'a.mp4',
    result_text: null,
    created_at: '2026-11-14T00:00:00Z',
    ...over,
  };
}

function testPresentVideo() {
  console.log('  • trình bày job video');
  const p = presentJob(job());
  check(p.has_file === true, 'job xong có file thì has_file = true');
  check(!('options' in p) && !('user_id' in p) && !('output_key' in p), 'không lộ options, user_id, output_key');
  check(p.result_text === null, 'video không có result_text');
}

function testPresentNotReady() {
  console.log('  • job chưa xong');
  const p = presentJob(job({ status: 'running', output_key: null }));
  check(p.has_file === false, 'job đang chạy: has_file = false');
}

function testPresentText() {
  console.log('  • job kịch bản / prompt');
  const p = presentJob(job({ kind: 'script', output_key: null, result_text: 'Phần 1...' }));
  check(p.result_text === 'Phần 1...', 'kịch bản xong trả về result_text');
  check(p.has_file === false, 'kịch bản không có file');
  const failed = presentJob(job({ kind: 'script', status: 'failed', output_key: null, result_text: 'x' }));
  check(failed.result_text === null, 'job lỗi không trả result_text');
}

function testOpenApi() {
  console.log('  • đặc tả OpenAPI');
  check(OPENAPI_SPEC.openapi.startsWith('3.1'), 'phiên bản OpenAPI 3.1');
  const paths = Object.keys(OPENAPI_SPEC.paths);
  for (const required of ['/me', '/tokens', '/jobs', '/jobs/{id}', '/jobs/{id}/download', '/jobs/{id}/cancel']) {
    check(paths.includes(required), `có đường dẫn ${required}`);
  }
  const jobsOps = (OPENAPI_SPEC.paths as Record<string, Record<string, unknown>>)['/jobs'];
  check('post' in jobsOps && 'get' in jobsOps, '/jobs có cả GET và POST');
}

export function runApiV1ContractTests() {
  console.log('\n📄 Test hợp đồng API (/api/v1)');
  testPresentVideo();
  testPresentNotReady();
  testPresentText();
  testOpenApi();
}
