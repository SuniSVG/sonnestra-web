'use client';

/** Các tư thế lấy từ media Artes (đã tách nền), nằm trong public/artes. */
export type ArtesPose = 'happy' | 'curious' | 'sleep' | 'glow' | 'icon';

const SRC: Record<ArtesPose, string> = {
  happy: '/artes/chibi-happy.png',
  curious: '/artes/chibi-curious.png',
  sleep: '/artes/chibi-sleep.png',
  glow: '/artes/glow.png',
  icon: '/artes/icon.png',
};

interface Props {
  pose?: ArtesPose;
  /** Chiều cao hiển thị (px). Chiều rộng theo tỷ lệ ảnh. */
  size?: number;
  /** Có nhãn thì đọc được; không có thì ẩn khỏi trình đọc màn hình. */
  label?: string;
}

/** Hình nhân vật Artes trong khung chat. Chỉ hiển thị ảnh, không có chuyển động hay widget bay. */
export default function ArtesCharacter({ pose = 'happy', size = 28, label }: Props) {
  return (
    <img
      src={SRC[pose]}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      draggable={false}
      decoding="async"
      className="ac-character"
      style={{ height: size, width: 'auto' }}
    />
  );
}
