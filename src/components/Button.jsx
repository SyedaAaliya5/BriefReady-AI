import { cn } from '../utils/cn';

const VARIANT_STYLES = {
  primary:
    'bg-navy-900 text-white hover:bg-navy-800 shadow-sm hover:shadow border border-transparent',
  accent:
    'bg-teal-600 text-white hover:bg-teal-700 shadow-sm hover:shadow border border-transparent',
  secondary:
    'bg-white text-navy-900 hover:bg-slate-50 border border-slate-200 hover:border-slate-300 shadow-[0_1px_2px_rgba(11,22,44,0.04)]',
  outlineLight:
    'bg-transparent text-white hover:bg-white/10 border border-white/25 hover:border-white/40',
  ghost:
    'bg-transparent text-slate-600 hover:text-navy-900 hover:bg-slate-100 border border-transparent',
};

const SIZE_STYLES = {
  sm: 'h-9 px-3.5 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-5 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-[15px] rounded-xl gap-2',
};

/**
 * Reusable action button that renders as either a <button> or an <a>.
 */
export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}) {
  return (
    <Component
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-200 ease-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        VARIANT_STYLES[variant] || VARIANT_STYLES.primary,
        SIZE_STYLES[size] || SIZE_STYLES.md,
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
