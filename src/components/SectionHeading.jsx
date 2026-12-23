import { cn } from '../utils/cn';

/**
 * Standardized section header with optional eyebrow badge, title, and lead text.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  theme = 'light',
  className,
}) {
  const isCentered = align === 'center';
  const isDark = theme === 'dark';

  return (
    <div
      className={cn(
        'max-w-2xl',
        isCentered && 'mx-auto text-center',
        className
      )}
    >
      {eyebrow && (
        <p
          className={cn(
            'mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em]',
            isDark ? 'text-teal-400' : 'text-teal-700'
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              isDark ? 'bg-teal-400' : 'bg-teal-600'
            )}
            aria-hidden="true"
          />
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          'text-2xl font-semibold tracking-[-0.025em] sm:text-3xl lg:text-[2.15rem] lg:leading-[1.2]',
          isDark ? 'text-white' : 'text-navy-900'
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            'mt-3.5 text-[15px] leading-relaxed sm:text-base',
            isDark ? 'text-slate-300' : 'text-slate-600'
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
