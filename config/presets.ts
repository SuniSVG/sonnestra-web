import type { VideoDuration } from './pricing';
export type PipelineMode = 'text_to_video' | 'image_to_video' | 'long_video';

export interface SonnestraPreset {
  id: string;
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
  pipeline: PipelineMode;
  defaultDuration: VideoDuration;
  defaultRatio: '9:16' | '16:9' | '1:1';
  promptHelper: string;
  promptHelperEn: string;
}

export const SONNESTRA_PRESETS: SonnestraPreset[] = [
  {
    id: 'preset_product_showcase',
    label: 'Cận cảnh Sản phẩm (Image-to-Video)',
    labelEn: 'Product Close-up (Image-to-Video)',
    description: 'Tải ảnh sản phẩm có sẵn, Wan 2.2 giữ chuẩn nhận diện và tạo chuyển động xoay mượt.',
    descriptionEn: 'Upload an existing product photo. Wan 2.2 keeps the product identity and creates a smooth rotating motion.',
    pipeline: 'image_to_video',
    defaultDuration: '5s',
    defaultRatio: '9:16',
    promptHelper: 'Góc quay cận cảnh chuyển động êm ái, ánh sáng mềm, tiêu cự 85mm phong cách thương mại cao cấp',
    promptHelperEn: 'Smooth close-up camera movement, soft lighting, 85mm lens, premium commercial style',
  },
  {
    id: 'preset_creative_ad',
    label: 'Kịch bản Sáng tạo (Text-to-Video)',
    labelEn: 'Creative Scene (Text-to-Video)',
    description: 'FLUX tạo ảnh chủ thể ban đầu, sau đó Wan 2.2 mở rộng thành video sống động.',
    descriptionEn: 'FLUX creates the main subject image first, then Wan 2.2 expands it into a lively video.',
    pipeline: 'text_to_video',
    defaultDuration: '5s',
    defaultRatio: '9:16',
    promptHelper: 'Phong cách điện ảnh cinematic, màu sắc ấm áp, độ chi tiết cao 4K, chuyển động mượt mà tự nhiên',
    promptHelperEn: 'Cinematic film style, warm colors, high detail 4K, smooth and natural motion',
  },
  {
    id: 'preset_cinematic_story',
    label: 'Chuỗi Video Dài (Chain Long Video)',
    labelEn: 'Long Video Chain (Chain Long Video)',
    description: 'Nối khung hình cuối (chain) tạo video 10-15s liền mạch cho kịch bản kể chuyện.',
    descriptionEn: 'Chains the last frame to create a seamless 10–15s video for storytelling.',
    pipeline: 'long_video',
    defaultDuration: '10s',
    defaultRatio: '16:9',
    promptHelper: 'Góc máy drone bay chậm từ trên cao xuống, phong cảnh thiên nhiên hùng vĩ bao la trong nắng chiều',
    promptHelperEn: 'Slow drone shot descending from high above, vast majestic natural landscape in afternoon sunlight',
  },
];
