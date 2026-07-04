import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async ({ requestLocale }) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;

  // Ensure a valid locale is used
  if (!locale || !['en', 'ro'].includes(locale)) {
    locale = 'ro';
  }

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default
  };
});
