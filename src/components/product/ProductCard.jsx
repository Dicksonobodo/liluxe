import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useWishlist } from '../../hooks/useWishlist';
import { useToast } from '../ui/useToast';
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

const ProductCard = ({ product }) => {
  const { id, name, price, images, category, averageRating, reviewCount, sizes, createdAt } = product;
  const navigate = useNavigate();
  const toast = useToast();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [navigating, setNavigating] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const mainImage = images?.[0] || '/placeholder.png';
  const hoverImage = images?.[1];
  const href = `/product/${id}`;

  const totalStock = sizes?.reduce((sum, s) => sum + (s.stock || 0), 0) || 0;
  const isOutOfStock = totalStock === 0;
  const isLowStock = !isOutOfStock && totalStock <= 3;
  const isNew = isRecent(createdAt);
  const saved = isInWishlist(id);
  const rating = Number(averageRating) || 0;

  const handleOpen = (e) => {
    // Let cmd/ctrl-click open a new tab as normal
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setNavigating(true);
    setTimeout(() => navigate(href), 300);
  };

  const handleSave = () => {
    toggleWishlist(id);
    toast.success(saved ? 'Removed from saved' : 'Added to saved!');
  };

  return (
    <article className="group relative">
      {/* Image */}
      <div className="relative overflow-hidden rounded-2xl bg-stone-100">
        <Link to={href} onClick={handleOpen} className="block aspect-[4/5]" aria-label={name}>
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

          {/* Soft fade at the bottom so badges stay legible on light photos */}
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

          {/* View hint (desktop hover) */}
          <span className="absolute inset-x-3 bottom-3 hidden translate-y-2 rounded-full bg-white/90 py-2.5 text-center text-xs font-medium uppercase tracking-wider text-stone-900 opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:block">
            {isOutOfStock ? 'View details' : 'Quick view'}
          </span>

          {/* Navigating overlay */}
          <AnimatePresence>
            {navigating && (
              <motion.span
                className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-stone-900 border-t-transparent" />
              </motion.span>
            )}
          </AnimatePresence>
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
      </div>

      {/* Info */}
      <Link to={href} onClick={handleOpen} className="block px-0.5 pt-3">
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
