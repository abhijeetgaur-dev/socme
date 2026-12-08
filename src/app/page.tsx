import { connection } from 'next/server';
import { getAllAccounts, maskAccountCredentials } from '@/lib/storage';
import { HomeClient, Tab } from '@/components/HomeClient';
import { PLATFORMS, PlatformId } from '@/types';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; error?: string; connected?: string }>;
}) {
  await connection();
  const { tab, error, connected } = await searchParams;
  const tabs: Tab[] = ['composer', 'history', 'accounts'];

  return (
    <HomeClient
      initialAccounts={getAllAccounts().map(maskAccountCredentials)}
      initialTab={tabs.find((t) => t === tab) ?? 'composer'}
      notice={
        error
          ? { success: false, message: error }
          : connected && connected in PLATFORMS
          ? { success: true, message: `${PLATFORMS[connected as PlatformId].name} is connected.` }
          : null
      }
    />
  );
}
