/** Shared theme-aware Tailwind classes for modal headers, footers, and secondary buttons. */
export const modalDividerClass = (isDark: boolean) => (isDark ? 'border-gray-700' : 'border-gray-200');

export const modalSecondaryButtonClass = (isDark: boolean) =>
  isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100';

export const modalCardCancelButtonClass = (isDark: boolean) =>
  isDark ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-700';
