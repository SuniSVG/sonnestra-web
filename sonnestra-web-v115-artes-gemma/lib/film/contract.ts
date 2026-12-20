import { z } from 'zod';

/**
 * Hợp đồng callback từ n8n về web. Phải khớp với workflow trong docs/n8n-film-pipeline.md.
 * `file` là khóa file trên media server (ví dụ film/<jobId>/look-1.mp4), không phải URL.
 */
export const filmCallbackSchema = z.object({
  jobId: z.string().uuid(),
  status: z.enum(['running', 'done', 'failed']),
  videos: z
    .array(
      z.object({
        nodeId: z.string().max(40),
        outfit: z.string().max(200).optional(),
        file: z.string().min(1).max(300),
        durationSec: z.number().positive().max(60).optional(),
      })
    )
    .max(12)
    .default([]),
  error: z.string().max(500).optional(),
});

export type FilmCallback = z.infer<typeof filmCallbackSchema>;
