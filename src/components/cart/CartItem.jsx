import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { formatNaira } from '../../utils/format';

const StepButton = ({ label, onClick, disabled, children }) => (
  <motion.button
    type="button"
    aria-label={label}
    onClick={onClick}
    disabled={disabled}
    whileTap={disabled ? undefined : { scale: 0.85 }}
    className="flex h-8 w-8 items-center justify-center rounded-full text-stone-700 transition-colors hover:bg-white hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
  >
    {children}
  </motion.button>
);

const CartItem = ({ item, onUpdateQuantity, onRemove, compact = false }) => {
  const { id, name, price, image, selectedSize, selectedColor, quantity, maxStock } = item;

  if (compact) {
    return (
      <div className="flex gap-4">
        <Link to={`/product/${id}`} className="flex-shrink-0">
          <div className="w-20 h-20 bg-stone-100">
            <img src={image} alt={name} className="w-full h-full object-cover" />
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          <Link to={`/product/${id}`}>
            <h3 className="font-medium text-sm mb-1 hover:text-stone-600 transition-colors line-clamp-2">{name}</h3>
          </Link>
          <p className="text-sm text-stone-600">
            Size: {selectedSize}
            {selectedColor && ` • Color: ${selectedColor}`}
          </p>
          <p className="font-medium text-sm">{formatNaira(price)}</p>
        </div>

        <div className="text-right">
          <p className="text-sm font-medium mb-1">×{quantity}</p>
          <p className="text-sm text-stone-600">{formatNaira(price * quantity)}</p>
        </div>
      </div>
    );
  }

  const atMax = quantity >= maxStock;
  const lowStock = maxStock > 0 && maxStock <= 3;

  return (
    <div className="group relative flex gap-4 md:gap-6">
      {/* Image */}
      <Link to={`/product/${id}`} className="flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
        <img
          src={image}
          alt={name}
          className="h-32 w-24 object-cover transition-transform duration-700 ease-out group-hover:scale-105 md:h-40 md:w-32"
        />
      </Link>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="pr-8">
          <Link to={`/product/${id}`}>
            <h3 className="line-clamp-2 font-medium leading-snug transition-colors hover:text-stone-600 md:text-lg">
              {name}
            </h3>
          </Link>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs text-stone-600">Size {selectedSize}</span>
            {selectedColor && (
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs capitalize text-stone-600">{selectedColor}</span>
            )}
          </div>

          <p className="mt-2 text-sm text-stone-500">{formatNaira(price)} each</p>
        </div>

        {/* Quantity + line total */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-stone-100 p-1">
              <StepButton
                label={quantity === 1 ? `Remove ${name}` : 'Decrease quantity'}
                onClick={() => onUpdateQuantity(id, selectedSize, quantity - 1, selectedColor)}
              >
                {quantity === 1 ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" d="M5 12h14" />
                  </svg>
                )}
              </StepButton>

              <span className="relative w-6 overflow-hidden text-center text-sm font-medium tabular-nums">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={quantity}
                    className="block"
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -12, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {quantity}
                  </motion.span>
                </AnimatePresence>
              </span>

              <StepButton
                label="Increase quantity"
                onClick={() => onUpdateQuantity(id, selectedSize, quantity + 1, selectedColor)}
                disabled={atMax}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" d="M12 5v14M5 12h14" />
                </svg>
              </StepButton>
            </div>

            {(atMax || lowStock) && (
              <p className="mt-1.5 text-[11px] text-amber-700">
                {atMax ? 'Max available in cart' : `Only ${maxStock} left`}
              </p>
            )}
          </div>

          <p className="font-medium tabular-nums md:text-lg">{formatNaira(price * quantity)}</p>
        </div>
      </div>

      {/* Remove */}
      <button
        type="button"
        onClick={() => onRemove(id, selectedSize, selectedColor)}
        aria-label={`Remove ${name}`}
        className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-900"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};

export default CartItem;
