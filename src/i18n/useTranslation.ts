import { useAppStore } from '@/store/useAppStore';
import { t, type TranslationKey } from './translations';

export function useTranslation() {
  const locale = useAppStore((s) => s.locale);
  return {
    t: (key: TranslationKey, params?: Record<string, string>) => t(key, locale, params),
    locale,
  };
}
