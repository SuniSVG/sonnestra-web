import { notFound } from 'next/navigation';
import SimulateStudio from '@/components/simulate/SimulateStudio';
import { isSimulatePlatform } from '@/components/simulate/platforms';

export default async function SimulatePlatformPage({
  params,
}: {
  params: Promise<{ platform: string }>;
}) {
  const { platform } = await params;
  if (!isSimulatePlatform(platform)) notFound();
  return <SimulateStudio platform={platform} />;
}
