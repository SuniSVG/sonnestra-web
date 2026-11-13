import type { VideoDuration } from './pricing';
export type PipelineMode = 'text_to_video' | 'image_to_video' | 'long_video';

export interface SonnestraPreset {
  id: string;
  label: string;
  description: string;
  pipeline: PipelineMode;
  defaultDuration: VideoDuration;
  defaultRatio: '9:16' | '16:9' | '1:1';
  promptHelper: string;
}

export const SONNESTRA_PRESETS: SonnestraPreset[] = [
  {
    id: 'preset_product_showcase',
    label: 'Cận cảnh Sản phẩm (Image-to-Video)',
    description: 'Tải ảnh sản phẩm có sẵn, Wan 2.2 giữ chuẩn nhận diện và tạo chuyển động xoay mượt.',
    pipeline: 'image_to_video',
    defaultDuration: '5s',
    defaultRatio: '9:16',
    promptHelper: 'Góc quay cận cảnh chuyển động êm ái, ánh sáng mềm, tiêu cự 85mm phong cách thương mại cao cấp',
  },
  {
    id: 'preset_creative_ad',
    label: 'Kịch bản Sáng tạo (Text-to-Video)',
    description: 'FLUX tạo ảnh chủ thể ban đầu, sau đó Wan 2.2 mở rộng thành video sống động.',
    pipeline: 'text_to_video',
    defaultDuration: '5s',
    defaultRatio: '9:16',
    promptHelper: 'Phong cách điện ảnh cinematic, màu sắc ấm áp, độ chi tiết cao 4K, chuyển động mượt mà tự nhiên',
  },
  {
    id: 'preset_cinematic_story',
    label: 'Chuỗi Video Dài (Chain Long Video)',
    description: 'Nối khung hình cuối (chain) tạo video 10-15s liền mạch cho kịch bản kể chuyện.',
    pipeline: 'long_video',
    defaultDuration: '10s',
    defaultRatio: '16:9',
    promptHelper: 'Góc máy drone bay chậm từ trên cao xuống, phong cảnh thiên nhiên hùng vĩ bao la trong nắng chiều',
  },
];
