import { NextResponse } from 'next/server';

/**
 * Đường dẫn cố định cho link tải Sonnestra Desktop App.
 * Khi đổi link trên Drive, chỉ cần sửa hằng số này.
 */
const DESKTOP_APP_URL = 'https://drive.google.com/file/d/1BTjJxF1Hjo8QfKWd31GJtnDQBqghT_Y9/view?usp=sharing';

/** Chuyển hướng người dùng tới bản tải Desktop App. */
export function GET() {
  return NextResponse.redirect(DESKTOP_APP_URL, { status: 302 });
}
