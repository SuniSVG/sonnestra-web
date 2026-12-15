import type { Metadata } from 'next';
import KeywordLanding from '@/components/seo/KeywordLanding';
import { KEYWORD_PAGES } from '@/config/seo-keywords';
import { getLocale } from '@/lib/i18n/server';
import { withSeo } from '@/lib/seo/meta';
import { siteOrigin } from '@/lib/seo/site';
import { pick } from '@/lib/i18n/pick';

const PAGE = KEYWORD_PAGES[0];

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const en = locale === 'en';
  return withSeo(
    {
      title: pick(locale, { en: PAGE.title.en, vi: PAGE.title.vi }),
      description: pick(locale, { en: PAGE.description.en, vi: PAGE.description.vi }),
      keywords: pick(locale, { en: [...PAGE.keywords.en], vi: [...PAGE.keywords.vi] }),
    },
    PAGE.path,
    pick(locale, { en: 'en', vi: 'vi' })
  );
}

export default async function Page() {
  const locale = await getLocale();
  const en = locale === 'en';
  return <KeywordLanding page={PAGE} en={en} origin={siteOrigin()} />;
}
