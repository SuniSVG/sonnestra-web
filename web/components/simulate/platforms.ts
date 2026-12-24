import type { PlatformMode } from '@/lib/simulate/zalo-types';

/** Bốn chế độ nền tảng của tab Mô phỏng, theo thứ tự hiển thị trong menu. */
export const SIMULATE_PLATFORMS: readonly PlatformMode[] = ['zalo', 'messenger', 'discord', 'threads'];

export function isSimulatePlatform(value: string): value is PlatformMode {
  return (SIMULATE_PLATFORMS as readonly string[]).includes(value);
}
