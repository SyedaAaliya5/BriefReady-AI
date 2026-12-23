import { cn } from '../utils/cn';

/**
 * Reusable BriefReady AI logo mark and wordmark.
 * Supports "light" (for light surfaces) and "dark" (for navy surfaces) variants.
 */
export function BrandLogo({ variant = 'light', showTagline = false, className }) {
  const isDark = variant === 'dark';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={isDark ? '#142646' : '#0B162C'}
        />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke={isDark ? '#2DD4BF' : '#0B162C'}
          strokeOpacity={isDark ? '0.28' : '0.1'}
          strokeWidth="1.5"
        />
        <path
          d="M12.5 11.5C12.5 10.6716 13.1716 10 14 10H23L27.5 14.5V28.5C27.5 29.3284 26.8284 30 26 30H14C13.1716 30 12.5 29.3284 12.5 28.5V11.5Z"
          fill="#FFFFFF"
          fillOpacity="0.1"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M22.5 10V15H27.5"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M16.2 21.5L18.9 24.2L24.2 18.8"
          stroke="#2DD4BF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[17px] font-semibold tracking-[-0.02em]',
            isDark ? 'text-white' : 'text-navy-900'
          )}
        >
          BriefReady
          <span className="ml-1 font-medium text-teal-500">AI</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-1 text-[11px] font-medium tracking-wide',
              isDark ? 'text-slate-400' : 'text-slate-500'
            )}
          >
            Scope Intelligence Platform
          </span>
        )}
      </span>
    </span>
  );
}
