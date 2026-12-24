/** Các bước kiểm tra kết nối Gradio, theo thứ tự. */
export type GradioStage = 'connect' | 'view_api' | 'endpoint' | 'params' | 'done';

export interface GradioDiagnosis {
  ok: boolean;
  stage: GradioStage;
  message: string;
  endpoint?: string;
  endpoints?: string[];
  params?: string[];
  /** 'param': lịch sử gửi qua tham số đặt tên. 'embedded': nhúng vào nội dung câu hỏi. */
  historyMode?: 'param' | 'embedded';
  /** false: Space không có tham số system, nên persona Artes 1.0 không được áp dụng. */
  systemParam?: boolean;
  latencyMs: number;
}
