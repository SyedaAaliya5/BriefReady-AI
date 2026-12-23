import { useCallback } from 'react';
import { useAppContext } from '../context/AppContext';
import { translate } from '../data/translations';

/**
 * Lightweight hook returning the active language (`'en' | 'hi'`),
 * setter, and `t(key)` helper.
 */
export function useTranslation() {
  const { language, setLanguage } = useAppContext();

  const t = useCallback(
    (key, fallback = '') => translate(language, key, fallback),
    [language]
  );

  return { language, setLanguage, t };
}
