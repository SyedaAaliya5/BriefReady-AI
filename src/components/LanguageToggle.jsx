import { useTranslation } from '../hooks/useTranslation';
import { cn } from '../utils/cn';

/**
 * Compact EN / हिन्दी segmented language switcher persisted in localStorage.
 */
export function LanguageToggle({ className }) {
  const { language, setLanguage } = useTranslation();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        'inline-flex items-center rounded-lg border border-slate-200 bg-surface-canvas p-0.5 text-[11px] font-semibold',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={cn(
          'rounded-md px-2 py-1 transition-colors cursor-pointer',
          language === 'en'
            ? 'bg-navy-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-navy-900'
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('hi')}
        aria-pressed={language === 'hi'}
        className={cn(
          'rounded-md px-2 py-1 transition-colors cursor-pointer',
          language === 'hi'
            ? 'bg-navy-900 text-white shadow-xs'
            : 'text-slate-600 hover:text-navy-900'
        )}
      >
        हिन्दी
      </button>
    </div>
  );
}
