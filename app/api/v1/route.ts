import { apiOk } from '@/lib/api-v1/respond';

/** GET /api/v1: không cần khóa. Liệt kê các endpoint để người mới thử nhanh. */
export async function GET() {
  return apiOk({
    service: 'sonnestra',
    api: 'v1',
    auth: 'Authorization: Bearer snk_...  (hoặc X-API-Key: snk_...)',
    endpoints: [
      'GET /api/v1/health (không cần khóa)',
      'GET /api/v1/me',
      'GET /api/v1/tokens',
      'GET /api/v1/jobs',
      'POST /api/v1/jobs',
      'GET /api/v1/jobs/{id}',
      'GET /api/v1/jobs/{id}/download',
      'GET /api/v1/jobs/{id}/download?variant=fast',
      'POST /api/v1/jobs/{id}/cancel',
      'POST /api/v1/uploads/reference',
      'GET /api/v1/prompts',
      'GET /api/v1/script-prompts',
    ],
    docs: 'docs/API-V1.md',
  });
}
