/** Đặc tả OpenAPI 3.1 của /api/v1. Phục vụ tại GET /api/v1/openapi.json (công khai, không cần khóa). */
export const OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'SONNESTRA API',
    version: '1.0.0',
    description:
      'API riêng của web SONNESTRA. Xác thực bằng API key dạng Bearer (snk_...). Tạo khóa trong Cài đặt > API.',
  },
  servers: [{ url: '/api/v1' }],
  security: [{ bearerKey: [] }],
  components: {
    securitySchemes: {
      bearerKey: { type: 'http', scheme: 'bearer', description: 'API key snk_...' },
    },
    schemas: {
      Error: {
        type: 'object',
        required: ['error'],
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: { code: { type: 'string' }, message: { type: 'string' } },
          },
        },
      },
      Job: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          kind: { type: 'string', enum: ['video', 'image', 'prompt', 'script'] },
          status: { type: 'string', enum: ['queued', 'running', 'done', 'failed', 'cancelled', 'refunded'] },
          prompt: { type: 'string' },
          credit_cost: { type: 'integer' },
          provider: { type: 'string' },
          attempts: { type: 'integer' },
          error: { type: ['string', 'null'] },
          created_at: { type: 'string', format: 'date-time' },
          started_at: { type: ['string', 'null'], format: 'date-time' },
          finished_at: { type: ['string', 'null'], format: 'date-time' },
          has_file: { type: 'boolean' },
          result_text: { type: ['string', 'null'] },
        },
      },
      CreateJob: {
        type: 'object',
        required: ['prompt'],
        description:
          'Body giống POST /api/jobs của web. Các trường chính: kind, prompt, duration, aspectRatio, resolution, style, pipeline, service, referenceImages, voiceover, imageService, scriptOptions, promptOptions, lookbook. Giá credit được tính ở server.',
        properties: {
          kind: { type: 'string', enum: ['video', 'image', 'prompt', 'script'], default: 'video' },
          prompt: { type: 'string' },
        },
        additionalProperties: true,
      },
    },
  },
  paths: {
    '/me': {
      get: {
        summary: 'Số dư credit của tài khoản',
        responses: { 200: { description: 'OK' }, 401: { $ref: '#/components/schemas/Error' } },
      },
    },
    '/tokens': {
      get: {
        summary: 'Tổng hợp token (gói, hồi, nạp thêm)',
        responses: { 200: { description: 'OK' }, 401: { $ref: '#/components/schemas/Error' } },
      },
    },
    '/jobs': {
      get: {
        summary: 'Danh sách tác vụ, mới nhất trước',
        parameters: [
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
          {
            name: 'status',
            in: 'query',
            schema: { type: 'string', enum: ['queued', 'running', 'done', 'failed', 'cancelled', 'refunded'] },
          },
        ],
        responses: { 200: { description: 'OK' }, 400: { $ref: '#/components/schemas/Error' } },
      },
      post: {
        summary: 'Tạo tác vụ mới (trừ credit)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateJob' } } },
        },
        responses: {
          201: { description: 'Đã tạo' },
          400: { $ref: '#/components/schemas/Error' },
          402: { description: 'Không đủ credit', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          429: { description: 'Quá nhanh (5 tác vụ/phút) hoặc đã đạt giới hạn đồng thời' },
        },
      },
    },
    '/jobs/{id}': {
      get: {
        summary: 'Chi tiết một tác vụ',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'OK' }, 404: { $ref: '#/components/schemas/Error' } },
      },
    },
    '/jobs/{id}/download': {
      get: {
        summary: 'Chuyển hướng (302) tới link video có chữ ký, hết hạn 10 phút',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          302: { description: 'Chuyển hướng tới media server' },
          404: { $ref: '#/components/schemas/Error' },
          409: { description: 'Chưa sẵn sàng', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/jobs/{id}/cancel': {
      post: {
        summary: 'Hủy tác vụ đang xếp hàng và hoàn credit',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Đã hủy' },
          404: { $ref: '#/components/schemas/Error' },
          409: { description: 'Không hủy được (tác vụ đã chạy)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
  },
} as const;
