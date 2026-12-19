'use client';

interface Props {
  size?: number;
  /** Có nhãn thì đọc được (ví dụ "Artes"); không có thì ẩn khỏi trình đọc màn hình. */
  label?: string;
}

/**
 * Hình nhân vật Artes (2D, chibi), vẽ bằng SVG thuần để hiển thị trong khung chat.
 * Chỉ nằm trong chat: không có widget bay, không có canvas. Bảng màu lấy từ
 * biến --ac-* nên tự đổi theo chế độ sáng/tối.
 */
export default function ArtesCharacter({ size = 24, label }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className="ac-character"
    >
      {/* cánh */}
      <path d="M13 26 C4 22 3 12 9 9 C12 14 14 18 16 24 Z" className="ch-soft ch-line" strokeWidth="1.2" />
      <path d="M35 26 C44 22 45 12 39 9 C36 14 34 18 32 24 Z" className="ch-soft ch-line" strokeWidth="1.2" />
      {/* tóc */}
      <path d="M11 22 C10 9 17 5 24 5 C31 5 38 9 37 22 C35 16 31 14 24 14 C17 14 13 16 11 22 Z" className="ch-green" />
      {/* nơ đỏ */}
      <path d="M31 8 L38 5 L37 11 Z" className="ch-red" />
      <path d="M31 8 L26 5 L27 11 Z" className="ch-red" />
      {/* mặt */}
      <ellipse cx="24" cy="25" rx="11" ry="11.5" fill="#FFFFFF" className="ch-line" strokeWidth="1.2" />
      {/* mắt */}
      <ellipse cx="19.5" cy="25" rx="1.8" ry="2.4" fill="#1F1E1D" />
      <ellipse cx="28.5" cy="25" rx="1.8" ry="2.4" fill="#1F1E1D" />
      <circle cx="20.1" cy="24.2" r="0.6" fill="#FFFFFF" />
      <circle cx="29.1" cy="24.2" r="0.6" fill="#FFFFFF" />
      {/* má hồng và miệng */}
      <ellipse cx="16.5" cy="29" rx="1.8" ry="1.1" className="ch-red" opacity="0.35" />
      <ellipse cx="31.5" cy="29" rx="1.8" ry="1.1" className="ch-red" opacity="0.35" />
      <path d="M22 31 Q24 32.8 26 31" fill="none" className="ch-mouth" strokeWidth="1.1" strokeLinecap="round" />
      {/* thân ngắn */}
      <path d="M17 36 Q24 39 31 36 L33 44 L15 44 Z" className="ch-green" opacity="0.9" />
    </svg>
  );
}
