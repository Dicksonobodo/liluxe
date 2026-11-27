import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useWishlist } from '../../hooks/useWishlist';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../ui/useToast';
import { ease } from '../ui/motion';
import { formatNaira } from '../../utils/format';

const NEW_FOR_DAYS = 14;

const toDate = (value) => {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate(); // Firestore Timestamp
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const isRecent = (createdAt) => {
  const date = toDate(createdAt);
  return date ? Date.now() - date.getTime() < NEW_FOR_DAYS * 24 * 60 * 60 * 1000 : false;
};

const BagPlusIcon = ({ className = 'h-[18px] w-[18px]' }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
    <path strokeLinecap="round" d="M12 13.5v4.5M9.75 15.75h4.5" />
  </svg>
);

const ProductCard = ({ product }) => {
  const { id, name, price, images, category, averageRating, reviewCount, createdAt } = product;
  const sizes = product.sizes || [];
  const colors = product.colors || [];
  const toast = useToast();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [loaded, setLoaded] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [color, setColor] = useState(colors[0]?.name || '');
  const [justAdded, setJustAdded] = useState(false);

  const mainImage = images?.[0] || '/placeholder.png';
  const hoverImage = images?.[1];
  const href = `/product/${id}`;

  const totalStock = sizes.reduce((sum, s) => sum + (s.stock || 0), 0);
  const isOutOfStock = totalStock === 0;
  const isLowStock = !isOutOfStock && totalStock <= 3;
  const isNew = isRecent(createdAt);
  const saved = isInWishlist(id);
  const rating = Number(averageRating) || 0;
  const inStockSizes = sizes.filter((s) => s.stock > 0);

  const handleSave = () => {
    toggleWishlist(id);
    toast.success(saved ? 'Removed from saved' : 'Added to saved!');
  };

  const add = (size) => {
    addToCart(product, size, 1, color);
    toast.success(`Added ${name} (${size}) to cart`);
    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
      setQuickOpen(false);
    }, 900);
  };

  // One size and no colour choice to make? Add straight away.
  const handleQuickAdd = () => {
    if (inStockSizes.length === 1 && colors.length <= 1) add(inStockSizes[0].size);
    else setQuickOpen(true);
  };

  return (
    <article className="group relative" onMouseLeave={() => !justAdded && setQuickOpen(false)}>
      {/* Image */}
      {/* isolate: keeps the heart/bag buttons layered inside the card, so they never cover the sticky search bar */}
      <div className="relative isolate overflow-hidden rounded-2xl bg-stone-100">
        <Link to={href} className="block aspect-[4/5]" aria-label={name}>
          {/* Shimmer until the photo arrives */}
          {!loaded && (
            <span className="absolute inset-0 animate-pulse bg-gradient-to-br from-stone-100 via-stone-200/70 to-stone-100" />
          )}

          <img
            src={mainImage}
            alt={name}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform,filter] duration-700 ease-out group-hover:scale-[1.04] ${
              loaded ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
            } ${hoverImage ? 'md:group-hover:opacity-0' : ''} ${isOutOfStock ? 'grayscale-[60%]' : ''}`}
          />

          {/* Second photo crossfades in on hover (desktop) */}
          {hoverImage && (
            <img
              src={hoverImage}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 hidden h-full w-full scale-[1.04] object-cover opacity-0 transition-[opacity,transform] duration-700 ease-out md:block md:group-hover:scale-100 md:group-hover:opacity-100"
            />
          )}

          {/* Soft fade at the bottom so controls stay legible on light photos */}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/10 to-transparent" />

          {/* Status badges */}
          <span className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5 md:left-3 md:top-3">
            {isOutOfStock ? (
              <span className="rounded-full bg-stone-900/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white backdrop-blur-sm">
                Sold out
              </span>
            ) : (
              <>
                {isNew && (
                  <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-900 backdrop-blur-sm">
                    New
                  </span>
                )}
                {isLowStock && (
                  <span className="rounded-full bg-amber-50/95 px-2.5 py-1 text-[10px] font-medium text-amber-800 backdrop-blur-sm">
                    Only {totalStock} left
                  </span>
                )}
              </>
            )}
          </span>
        </Link>

        {/* Save */}
        <motion.button
          type="button"
          onClick={handleSave}
          whileTap={{ scale: 0.8 }}
          aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
          aria-pressed={saved}
          className="absolute right-2.5 top-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-stone-900 shadow-sm backdrop-blur-sm transition-colors hover:bg-white md:right-3 md:top-3"
        >
          <motion.svg
            key={saved ? 'on' : 'off'}
            initial={{ scale: saved ? 0.5 : 1 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            fill={saved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
          </motion.svg>
        </motion.button>

        {/* Quick add triggers */}
        {!isOutOfStock && !quickOpen && (
          <>
            {/* Mobile: round button, always visible */}
            <motion.button
              type="button"
              onClick={handleQuickAdd}
              whileTap={{ scale: 0.85 }}
              aria-label={`Quick add ${name} to cart`}
              className="absolute bottom-2.5 right-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-sm backdrop-blur-sm md:hidden"
            >
              <BagPlusIcon />
            </motion.button>

            {/* Desktop: bar slides up on hover */}
            <button
              type="button"
              onClick={handleQuickAdd}
              className="absolute inset-x-3 bottom-3 z-20 hidden translate-y-2 items-center justify-center gap-2 rounded-full bg-white/90 py-2.5 text-xs font-medium uppercase tracking-wider text-stone-900 opacity-0 shadow-sm backdrop-blur-sm transition-all duration-300 hover:bg-white group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 md:flex"
            >
              <BagPlusIcon className="h-4 w-4" />
              Quick add
            </button>
          </>
        )}

        {/* Quick add panel: pick colour / size */}
        <AnimatePresence>
          {quickOpen && (
            <motion.div
              className="absolute inset-x-2 bottom-2 z-30 rounded-xl bg-white/95 p-3 shadow-lg backdrop-blur-md"
              initial={{ y: '110%', opacity: 0 }}
              animate={{ y: 0, opacity: 1, transition: { duration: 0.3, ease } }}
              exit={{ y: '110%', opacity: 0, transition: { duration: 0.2, ease } }}
            >
              {justAdded ? (
                <motion.div
                  className="flex items-center justify-center gap-2 py-3 text-sm font-medium"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <motion.path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.35, ease }}
                    />
                  </svg>
                  Added
                </motion.div>
              ) : (
                <>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">
                      {colors.length > 1 ? 'Colour & size' : 'Select size'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickOpen(false)}
                      aria-label="Close quick add"
                      className="-mr-1 flex h-6 w-6 items-center justify-center rounded-full text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {colors.length > 1 && (
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {colors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setColor(c.name)}
                          aria-label={c.name}
                          aria-pressed={color === c.name}
                          title={c.name}
                          className={`h-6 w-6 rounded-full border-2 transition-all ${
                            color === c.name ? 'border-stone-900 ring-2 ring-white ring-inset' : 'border-stone-200'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {sizes.map(({ size, stock }) => (
                      <button
                        key={size}
                        type="button"
                        disabled={!stock}
                        onClick={() => add(size)}
                        className="min-w-9 rounded-full border border-stone-200 px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-stone-900 hover:bg-stone-900 hover:text-white disabled:cursor-not-allowed disabled:text-stone-300 disabled:line-through disabled:hover:border-stone-200 disabled:hover:bg-transparent"
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Info */}
      <Link to={href} className="block px-0.5 pt-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-medium uppercase tracking-[0.18em] text-stone-500">{category}</span>
          {reviewCount > 0 && (
            <span className="flex flex-shrink-0 items-center gap-0.5 text-[11px] text-stone-600">
              <svg className="h-3 w-3 text-amber-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="font-medium">{rating.toFixed(1)}</span>
              <span className="text-stone-400">({reviewCount})</span>
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 text-sm leading-snug text-stone-900 transition-colors group-hover:text-stone-600 md:text-base">
          {name}
        </h3>

        <p className={`mt-1.5 text-sm font-semibold tabular-nums md:text-base ${isOutOfStock ? 'text-stone-400' : 'text-stone-900'}`}>
          {formatNaira(price)}
        </p>
      </Link>
    </article>
  );
};

export default ProductCard;
