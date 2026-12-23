/**
 * Joins conditional CSS class names cleanly, ignoring falsy values.
 * @param {...(string | boolean | null | undefined)} classes
 * @returns {string}
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
