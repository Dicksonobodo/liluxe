import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const SizeSelector = ({ sizes, selectedSize, onSelectSize, error }) => {
  const selectedStock = sizes.find((s) => s.size === selectedSize)?.stock;

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">
          Size{selectedSize && <span className="ml-2 normal-case tracking-normal text-stone-900">{selectedSize}</span>}
        </span>
        {selectedSize && selectedStock > 0 && (
          <span className={`text-xs ${selectedStock <= 3 ? 'text-amber-700' : 'text-stone-500'}`}>
            {selectedStock <= 3 ? `Only ${selectedStock} left` : `${selectedStock} in stock`}
          </span>
        )}
      </div>

      <motion.div
        className="flex flex-wrap gap-2"
        animate={error ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
      >
        {sizes.map(({ size, stock }) => {
          const isOutOfStock = !stock;
          const isSelected = selectedSize === size;

          return (
            <button
              key={size}
              type="button"
              onClick={() => !isOutOfStock && onSelectSize(size)}
              disabled={isOutOfStock}
              aria-pressed={isSelected}
              className={`relative isolate flex h-11 min-w-11 items-center justify-center rounded-full border px-4 text-sm font-medium transition-colors duration-200 ${
                isSelected
                  ? 'border-stone-900 text-white'
                  : isOutOfStock
                    ? 'cursor-not-allowed border-stone-200 text-stone-300 line-through'
                    : error
                      ? 'border-red-300 hover:border-stone-900'
                      : 'border-stone-200 hover:border-stone-900'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="size-selector-pill"
                  className="absolute inset-0 -z-10 rounded-full bg-stone-900"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              {size}
            </button>
          );
        })}
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.p
            className="mt-2 text-sm text-red-600"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SizeSelector;
