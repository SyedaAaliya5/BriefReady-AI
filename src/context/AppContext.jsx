import { createContext, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { DEFAULT_LANGUAGE, STORAGE_KEYS } from '../utils/constants';

const AppContext = createContext(null);

/**
 * Global application state provider.
 * Currently manages persistent preferences (such as language selection).
 * Designed to compose cleanly with future auth, profile, and project providers.
 */
export function AppProvider({ children }) {
  const [language, setLanguage] = useLocalStorage(
    STORAGE_KEYS.LANGUAGE,
    DEFAULT_LANGUAGE
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
    }),
    [language, setLanguage]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/**
 * Access global BriefReady AI application state.
 */
export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used inside an AppProvider.');
  }
  return context;
}
