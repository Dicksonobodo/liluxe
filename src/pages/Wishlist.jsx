import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWishlist } from '../hooks/useWishlist';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ProductCard from '../components/product/ProductCard';
import RelatedProducts from '../components/product/RelatedProducts';
import { Button } from '../components/ui';
import { ProductGridSkeleton } from '../components/ui/Skeleton';
import { ease, fadeUp, stagger } from '../components/ui/motion';

const GRID = 'grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4';

const EmptySaved = () => (
  <>
    <motion.div className="mx-auto max-w-md px-4 py-20 text-center md:py-28" initial="hidden" animate="visible" variants={stagger(0.08)}>
      <motion.div variants={fadeUp} className="relative mx-auto mb-8 h-28 w-28">
        <span className="absolute inset-0 rounded-full bg-stone-100" />
        <motion.svg
          className="absolute inset-0 m-auto h-12 w-12 text-stone-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.2}
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
        </motion.svg>
      </motion.div>
      <motion.p variants={fadeUp} className="mb-3 text-[11px] font-medium uppercase tracking-[0.3em] text-stone-500">
        Saved
      </motion.p>
      <motion.h1 variants={fadeUp} className="mb-4 font-serif text-3xl font-semibold md:text-4xl">
        Nothing saved yet
      </motion.h1>
      <motion.p variants={fadeUp} className="mb-10 text-stone-600">
        Tap the heart on any piece to keep it here for later.
      </motion.p>
      <motion.div variants={fadeUp}>
        <Link to="/shop">
          <Button variant="primary" size="lg" className="rounded-full">
            Start Shopping
          </Button>
        </Link>
      </motion.div>
    </motion.div>
    <div className="mx-auto max-w-screen-xl px-4 pb-12 md:px-6">
      <RelatedProducts title="New in" />
    </div>
  </>
);

const Wishlist = () => {
  const { wishlist } = useWishlist();
  // Cache of fetched products by id, so un-saving an item doesn't reload the whole page
  const [productsById, setProductsById] = useState({});
  const loading = wishlist.some((id) => !(id in productsById));

  useDocumentTitle('Saved');

  useEffect(() => {
    const missing = wishlist.filter((id) => !(id in productsById));
    if (missing.length === 0) return;
    let active = true;

    Promise.all(
      missing.map(async (productId) => {
        try {
          const snap = await getDoc(doc(db, 'products', productId));
          return [productId, snap.exists() ? { id: snap.id, ...snap.data() } : null];
        } catch (error) {
          console.error('Error fetching saved product:', error);
          return [productId, null];
        }
      })
    ).then((entries) => {
      if (!active) return;
      setProductsById((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });

    return () => {
      active = false;
    };
  }, [wishlist, productsById]);

  // Newest saves first; skip products that no longer exist
  const products = [...wishlist].reverse().map((id) => productsById[id]).filter(Boolean);

  if (loading && products.length === 0) {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.3em] text-stone-500">Your favourites</p>
        <h1 className="mb-8 font-serif text-3xl font-semibold md:text-4xl">Saved Items</h1>
        <ProductGridSkeleton count={4} />
      </div>
    );
  }

  if (products.length === 0) return <EmptySaved />;

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
      <motion.div
        className="mb-8 flex items-end justify-between gap-4 border-b border-stone-200 pb-6 md:mb-10"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.3em] text-stone-500">Your favourites</p>
          <h1 className="font-serif text-3xl font-semibold md:text-4xl">Saved Items</h1>
        </div>
        <span className="pb-1 text-sm text-stone-500 tabular-nums">
          {products.length} item{products.length !== 1 ? 's' : ''}
        </span>
      </motion.div>

      <motion.ul className={GRID} initial="hidden" animate="visible" variants={stagger(0.06)}>
        <AnimatePresence initial={false}>
          {products.map((product) => (
            <motion.li
              key={product.id}
              layout
              variants={fadeUp}
              exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.25, ease } }}
              transition={{ layout: { duration: 0.4, ease } }}
            >
              <ProductCard product={product} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      <p className="mt-10 text-center text-sm text-stone-500">
        Tap the heart on an item to remove it, or the bag button to add it to your cart.
      </p>

      <div className="mt-16">
        <RelatedProducts
          category={products[0]?.category}
          excludeIds={wishlist}
          title="More you might like"
        />
      </div>
    </div>
  );
};

export default Wishlist;
