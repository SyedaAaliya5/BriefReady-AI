import { AlertCircle } from 'lucide-react';
import { cn } from '../utils/cn';

/**
 * Standard accessible form field wrapper with label, optional hint, and error state.
 */
export function FormField({ id, label, hint, error, required, className, children }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={id}
          className="flex items-center gap-1 text-sm font-medium text-navy-900"
        >
          {label}
          {required && (
            <span className="text-teal-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-rose-600"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * Shared text input styling consistent across BriefReady AI forms.
 */
export function inputClassName(hasError = false) {
  return cn(
    'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 transition-all duration-150',
    hasError
      ? 'border-rose-400 focus:border-rose-500 focus:outline-none focus:ring-3 focus:ring-rose-500/15'
      : 'border-slate-200 hover:border-slate-300 focus:border-teal-600 focus:outline-none focus:ring-3 focus:ring-teal-600/15'
  );
}
