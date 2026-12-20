import { redirect } from 'next/navigation';

/** Đăng ký dùng chung giao diện với đăng nhập, chỉ khác chế độ. */
export default function RegisterPage() {
  redirect('/auth/login?mode=register');
}
