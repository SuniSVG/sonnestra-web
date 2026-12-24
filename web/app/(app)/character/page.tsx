import AuthGate from '@/components/AuthGate';
import CharacterStudio from '@/components/character/CharacterStudio';

/** Tạo nhân vật bốn góc (nền xám, mặt bình thản). Cần đăng nhập vì mỗi góc là một job ảnh. */
export default function CharacterPage() {
  return (
    <AuthGate
      next="/character"
      title="Tạo nhân vật"
      description="Đăng nhập để tạo nhân vật bốn góc bằng FLUX."
    >
      <CharacterStudio />
    </AuthGate>
  );
}
