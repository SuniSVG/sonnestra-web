import { ImageResponse } from 'next/og';

export const alt = 'SONNESTRA - AI cinematic video creation';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Ảnh chia sẻ mạng xã hội. Chỉ dùng chữ Latin để không phụ thuộc font có dấu tiếng Việt. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #0B1220 0%, #1A2540 100%)',
          color: '#F8FAFC',
        }}
      >
        <div style={{ fontSize: 28, color: '#FF9F1C', letterSpacing: 6, display: 'flex' }}>SONNESTRA</div>
        <div style={{ fontSize: 72, fontWeight: 800, marginTop: 24, display: 'flex' }}>AI Cinematic Video</div>
        <div style={{ fontSize: 34, color: '#94A3B8', marginTop: 20, display: 'flex' }}>
          Text and reference images to short videos for creators and brands
        </div>
      </div>
    ),
    { ...size }
  );
}
