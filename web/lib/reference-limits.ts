/**
 * Số ảnh tham chiếu tối đa theo loại đầu ra và dịch vụ. Dùng chung cho giao diện,
 * route tải ảnh và luồng tạo tác vụ, để ba nơi luôn khớp nhau.
 *
 *  - Video Pika H3 Flex: 9 ảnh (chế độ References của Pika).
 *  - Video Wan / LTX: 8 ảnh (MiniMax H3 Image dựng khung đầu, giới hạn 8).
 *  - Ảnh FLUX 3 Klein: 3 ảnh. Ảnh MiniMax H3 Image: 8 ảnh. Ảnh Qwen: không nhận ảnh.
 */
export const REFERENCE_MAX_PER_UPLOAD = 9;

export function maxReferenceImages(input: {
  kind?: 'video' | 'image' | 'script' | 'minimal_ads' | 'music' | 'video_translate' | 'affiliate_ads' | 'voice' | 'pixel' | 'source';
  service?: 'pika' | 'wan' | 'ltx';
  imageService?: 'flux' | 'qwen' | 'minimax';
  /** Chỉ áp dụng cho video: model dựng khung đầu. FLUX nhận tối đa 3 ảnh. */
  keyframeService?: 'flux' | 'minimax';
}): number {
  if (input.kind === 'script' || input.kind === 'minimal_ads' || input.kind === 'affiliate_ads') return 0;
  if (input.kind === 'music' || input.kind === 'voice') return 0;
  if (input.kind === 'pixel') return input.imageService === 'minimax' ? 8 : 3;
  if (input.kind === 'source') return 0;
  if (input.kind === 'image') {
    if (input.imageService === 'qwen') return 0;
    if (input.imageService === 'minimax') return 8;
    return 3;
  }
  if (input.keyframeService === 'flux') return 3;
  return (input.service ?? 'pika') === 'pika' ? 9 : 8;
}
