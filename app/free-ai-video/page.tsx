import type { Metadata } from 'next';
import KeywordLanding from '@/components/seo/KeywordLanding';
import { KEYWORD_PAGES } from '@/config/seo-keywords';
import { getLocale } from '@/lib/i18n/server';
import { withSeo } from '@/lib/seo/meta';
import { siteOrigin } from '@/lib/seo/site';

const PAGE = KEYWORD_PAGES[0];

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo(
    {
      title: en ? PAGE.title.en : PAGE.title.vi,
      description: en ? PAGE.description.en : PAGE.description.vi,
      keywords: en ? [...PAGE.keywords.en] : [...PAGE.keywords.vi],
    },
    PAGE.path,
    en ? 'en' : 'vi'
  );
}

export default async function Page() {
  const en = (await getLocale()) === 'en';
  return <KeywordLanding page={PAGE} en={en} origin={siteOrigin()} />;
}
