import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import ProductCard from './ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { useProducts } from '../../hooks/useProducts';
import { fadeUp, stagger } from '../ui/motion';

/**
 * A row of products from the same category, leaving out ones already shown (or in the cart).
 * Scrolls sideways on mobile, a 4-column grid on desktop.
 */
const RelatedProducts = ({ category, excludeIds = [], title = 'You may also like', limit = 4 }) => {
  const { products, loading } = useProducts(category ? { category } : {});

  const items = products
    .filter((p) => !excludeIds.includes(p.id))
    .filter((p) => p.sizes?.some((s) => s.stock > 0))
    .slice(0, limit);

  if (!loading && items.length === 0) return null;

  const cell = 'w-[46%] flex-shrink-0 snap-start sm:w-[31%] md:w-auto';

  return (
    <section className="border-t border-stone-200 pt-10 md:pt-14">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-serif text-2xl font-semibold md:text-3xl">{title}</h2>
        <Link
          to={category ? `/shop?category=${category}` : '/shop'}
          className="pb-1 text-sm text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline"
        >
          View all
        </Link>
      </div>

      <motion.div
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 no-scrollbar md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={stagger(0.07)}
      >
        {loading
          ? Array.from({ length: limit }).map((_, i) => (
              <div key={i} className={cell}>
                <ProductCardSkeleton />
              </div>
            ))
          : items.map((product) => (
              <motion.div key={product.id} variants={fadeUp} className={cell}>
                <ProductCard product={product} />
              </motion.div>
            ))}
      </motion.div>
    </section>
  );
};

export default RelatedProducts;
