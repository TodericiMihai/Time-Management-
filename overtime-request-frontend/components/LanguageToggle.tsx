'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { Globe } from 'lucide-react';
import { useEffect, useTransition } from 'react';

export default function LanguageToggle() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // Save locale to localStorage for persistence
  useEffect(() => {
    localStorage.setItem('preferred-locale', locale);
  }, [locale]);

  const toggleLanguage = () => {
    const newLocale = locale === 'en' ? 'ro' : 'en';

    // Use next-intl's routing utilities which handle locale prefixes correctly
    startTransition(() => {
      router.replace(pathname, { locale: newLocale });
    });
  };

  return (
    <button
      onClick={toggleLanguage}
      className="btn btn-ghost gap-2"
      aria-label="Toggle language"
      disabled={isPending}
    >
      {isPending ? (
        <span className="loading loading-spinner loading-sm"></span>
      ) : (
        <Globe className="w-5 h-5" />
      )}
      <span className="font-semibold">
        {locale === 'en' ? 'EN' : 'RO'}
      </span>
      <span className="text-xs opacity-70">
        {locale === 'en' ? '→ RO' : '→ EN'}
      </span>
    </button>
  );
}
