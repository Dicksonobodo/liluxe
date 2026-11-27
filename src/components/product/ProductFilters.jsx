import React, { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { backdrop, ease } from '../ui/motion';
import { PRICE_RANGES, SIZES, RATINGS, SORT_OPTIONS } from './filterOptions';

const Chip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`relative isolate rounded-full border px-4 py-2 text-sm transition-colors duration-200 ${
      active ? 'border-stone-900 text-white' : 'border-stone-200 text-stone-700 hover:border-stone-400'
    }`}
  >
    {active && (
      <motion.span
        className="absolute inset-0 -z-10 rounded-full bg-stone-900"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.2, ease }}
      />
    )}
    {children}
  </button>
);

const Group = ({ title, options, value, onChange }) => (
  <fieldset>
    <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">{title}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <Chip key={opt.value} active={value === opt.value} onClick={() => onChange(opt.value)}>
          {opt.label}
        </Chip>
      ))}
    </div>
  </fieldset>
);

const desktopQuery = '(min-width: 768px)';
const subscribe = (cb) => {
  const mql = window.matchMedia(desktopQuery);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
};
const useIsDesktop = () => useSyncExternalStore(subscribe, () => window.matchMedia(desktopQuery).matches);

/**
 * Filter sheet: slides up from the bottom on mobile, in from the right on desktop.
 * Changes apply instantly; the footer button just closes the sheet.
 */
const ProductFilters = ({ isOpen, onClose, filters, onChange, onClear, resultCount, loading }) => {
  const activeCount = [filters.priceRange, filters.size, filters.rating].filter(Boolean).length + (filters.sortBy !== 'newest' ? 1 : 0);

  // Close on Escape and lock page scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const isDesktop = useIsDesktop();
  const hidden = isDesktop ? { x: '100%' } : { y: '100%' };
  const shown = isDesktop ? { x: 0 } : { y: 0 };

  const set = (key) => (value) => onChange({ ...filters, [key]: value });

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filters">
          <motion.div {...backdrop} className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={onClose} />

          <motion.div
            className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[420px] md:rounded-none"
            initial={hidden}
            animate={{ ...shown, transition: { duration: 0.45, ease } }}
            exit={{ ...hidden, transition: { duration: 0.3, ease } }}
            drag={isDesktop ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
          >
            {/* Grab handle (mobile) */}
            <div className="flex justify-center pt-3 md:hidden">
              <span className="h-1 w-10 rounded-full bg-stone-300" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-4 pt-4 md:pt-8">
              <h2 className="font-serif text-2xl font-semibold">Filter & Sort</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close filters"
                className="flex h-9 w-9 items-center justify-center rounded-full text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Body - stop drag from hijacking scroll */}
            <div className="flex-1 space-y-8 overflow-y-auto px-6 pb-6" onPointerDownCapture={(e) => e.stopPropagation()}>
              <Group title="Sort by" options={SORT_OPTIONS} value={filters.sortBy} onChange={set('sortBy')} />
              <Group title="Price" options={PRICE_RANGES} value={filters.priceRange} onChange={set('priceRange')} />
              <Group title="Size" options={SIZES} value={filters.size} onChange={set('size')} />
              <Group title="Rating" options={RATINGS} value={filters.rating} onChange={set('rating')} />
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 border-t border-stone-200 px-6 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={onClear}
                disabled={activeCount === 0}
                className="px-2 py-3 text-sm text-stone-600 underline-offset-4 transition-colors hover:text-stone-900 hover:underline disabled:opacity-40 disabled:no-underline"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full bg-stone-900 px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-stone-800 active:scale-[0.98]"
              >
                {loading ? 'Updating…' : `Show ${resultCount} result${resultCount !== 1 ? 's' : ''}`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default ProductFilters;
