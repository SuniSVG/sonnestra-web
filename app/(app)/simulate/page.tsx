import { redirect } from 'next/navigation';

/** /simulate không có nền tảng: mở chế độ Zalo. */
export default function SimulateIndex() {
  redirect('/simulate/zalo');
}
