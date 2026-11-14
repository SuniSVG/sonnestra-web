import { check } from './assert';
import { AGENT_PAGES, buildLlmsTxt, buildAiCatalog } from '../lib/seo/agent-discovery';

export function runAgentDiscoveryTests() {
  console.log('\n--- 9. Testing llms.txt and ai-catalog.json ---');
  const origin = 'https://sonnestra.example';

  const llms = buildLlmsTxt(origin);
  check(llms.startsWith('# SONNESTRA'), 'llms.txt phải bắt đầu bằng tiêu đề H1');
  check(llms.includes('\n> '), 'llms.txt phải có dòng tóm tắt dạng blockquote');
  check(llms.includes('\n## Trang chính\n'), 'llms.txt phải có mục Trang chính');
  for (const p of AGENT_PAGES) {
    check(llms.includes(`](${origin}${p.path})`), `llms.txt phải liên kết tới ${p.path} bằng origin tuyệt đối`);
  }
  console.log('✓ llms.txt đúng định dạng và liên kết tuyệt đối');

  const cat = buildAiCatalog(origin) as { specVersion: string; host: { url: string }; entries: unknown[] };
  check(cat.specVersion === '1.0', 'ai-catalog phải có specVersion');
  check(cat.host.url === origin, 'ai-catalog phải khai báo host đúng origin');
  check(Array.isArray(cat.entries), 'ai-catalog phải có mảng entries');
  console.log('✓ ai-catalog.json đúng hợp đồng cơ bản');
}
