/** Chuỗi JSON-LD an toàn để nhúng vào <script>: thoát "<" để nội dung (ví dụ tiêu đề video) không đóng được thẻ script. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
