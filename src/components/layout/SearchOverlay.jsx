import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { ease } from '../ui/motion';
import { formatNaira } from '../../utils/format';

// Products are fetched once per visit, the first time search is opened
let productCache = null;
const loadProducts = async () => {
  if (!productCache) {
    const snap = await getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc')));
    productCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return productCache;
};

const CATEGORIES = [
  { value: 'clothes', label: 'Clothes' },
  { value: 'bags', label: 'Bags' },
  { value: 'shoes', label: 'Shoes' },
];

const matches = (product, term) =>
  product.name?.toLowerCase().includes(term) ||
  product.category?.toLowerCase().includes(term) ||
  product.description?.toLowerCase().includes(term);

const ResultRow = ({ product, onSelect }) => (
  <Link
    to={`/product/${product.id}`}
    onClick={onSelect}
    className="flex items-center gap-4 rounded-xl p-2 transition-colors hover:bg-stone-100"
  >
    <img
      src={product.images?.[0] || '/placeholder.png'}
      alt=""
      className="h-16 w-14 flex-shrink-0 rounded-lg bg-stone-100 object-cover"
      loading="lazy"
    />
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">{product.name}</span>
      <span className="block text-[11px] uppercase tracking-wider text-stone-500">{product.category}</span>
    </span>
    <span className="text-sm font-semibold tabular-nums">{formatNaira(product.price)}</span>
  </Link>
);

const SearchPanel = ({ onClose }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [term, setTerm] = useState('');
  const [products, setProducts] = useState(productCache);

  useEffect(() => {
    let active = true;
    loadProducts()
      .then((list) => active && setProducts(list))
      .catch((err) => console.error('Search failed to load products:', err));
    // Focus after the slide-in starts so mobile keyboards open reliably
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const q = term.trim().toLowerCase();
  const results = q && products ? products.filter((p) => matches(p, q)) : [];
  const newIn = products ? products.slice(0, 4) : [];

  const goToShop = (e) => {
    e.preventDefault();
    if (!q) return;
    onClose();
    navigate(`/shop?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search">
      <motion.div
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      <motion.div
        className="relative flex max-h-full flex-col bg-white shadow-2xl md:max-h-[80vh] md:rounded-b-3xl"
        initial={{ y: '-100%' }}
        animate={{ y: 0, transition: { duration: 0.45, ease } }}
        exit={{ y: '-100%', transition: { duration: 0.3, ease } }}
      >
        {/* Search field */}
        <form onSubmit={goToShop} className="mx-auto flex w-full max-w-3xl items-center gap-3 border-b border-stone-200 px-4 py-4 md:px-6 md:py-6">
          <svg className="h-5 w-5 flex-shrink-0 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search clothes, bags, shoes…"
            className="min-w-0 flex-1 bg-transparent font-serif text-xl placeholder:text-stone-400 focus:outline-none md:text-2xl [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1.5 text-sm text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
          >
            Cancel
          </button>
        </form>

        {/* Results */}
        <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:px-6">
          {!q ? (
            <>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">Browse</p>
              <div className="mb-8 flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <Link
                    key={c.value}
                    to={`/shop?category=${c.value}`}
                    onClick={onClose}
                    className="rounded-full border border-stone-200 px-4 py-2 text-sm transition-colors hover:border-stone-900"
                  >
                    {c.label}
                  </Link>
                ))}
              </div>

              {newIn.length > 0 && (
                <>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">New in</p>
                  <ul className="-mx-2">
                    {newIn.map((p) => (
                      <li key={p.id}>
                        <ResultRow product={p} onSelect={onClose} />
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : !products ? (
            <p className="py-8 text-center text-sm text-stone-500">Searching…</p>
          ) : results.length === 0 ? (
            <div className="py-10 text-center">
              <p className="mb-1 font-serif text-xl">No results for “{term.trim()}”</p>
              <p className="text-sm text-stone-500">Try another word, or browse a category.</p>
            </div>
          ) : (
            <>
              <ul className="-mx-2">
                <AnimatePresence initial={false}>
                  {results.slice(0, 6).map((p) => (
                    <motion.li
                      key={p.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ResultRow product={p} onSelect={onClose} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              <button
                type="button"
                onClick={goToShop}
                className="mt-4 w-full rounded-full bg-stone-900 py-3.5 text-sm font-medium text-white transition-colors hover:bg-stone-800"
              >
                See all {results.length} result{results.length !== 1 ? 's' : ''}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};

const SearchOverlay = ({ isOpen, onClose }) =>
  createPortal(<AnimatePresence>{isOpen && <SearchPanel onClose={onClose} />}</AnimatePresence>, document.body);

export default SearchOverlay;
