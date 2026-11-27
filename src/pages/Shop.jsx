import React, { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import ProductGrid from '../components/product/ProductGrid';
import ProductFilters from '../components/product/ProductFilters';
import { PRICE_RANGES, SIZES, RATINGS, SORT_OPTIONS } from '../components/product/filterOptions';
import Pagination from '../components/Pagination';
import { useProducts } from '../hooks/useProducts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ease } from '../components/ui/motion';

const PRODUCTS_PER_PAGE = 12;

const CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'clothes', label: 'Clothes' },
  { value: 'bags', label: 'Bags' },
  { value: 'shoes', label: 'Shoes' },
];

const DEFAULT_FILTERS = { priceRange: '', size: '', rating: '', sortBy: 'newest' };

const labelFor = (options, value) => options.find((o) => o.value === value)?.label;

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Category and search live in the URL so header links and the search panel stay in sync
  const category = searchParams.get('category') || '';
  const searchQuery = searchParams.get('q') || '';
  const [extraFilters, setExtraFilters] = useState(DEFAULT_FILTERS);
  const filters = { ...extraFilters, category };

  const [currentPage, setCurrentPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { products, loading } = useProducts(filters);

  const query = searchQuery.trim().toLowerCase();
  const filteredProducts = query
    ? products.filter(
        (p) => p.name.toLowerCase().includes(query) || p.description?.toLowerCase().includes(query)
      )
    : products;

  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + PRODUCTS_PER_PAGE);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateParams = (patch, options) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setSearchParams(next, options);
    setCurrentPage(1);
  };

  const setCategory = (value) => updateParams({ category: value });
  // replace: typing shouldn't add a history entry per keystroke
  const setSearchQuery = (value) => updateParams({ q: value }, { replace: true });

  const updateFilters = (next) => {
    const { category: nextCategory = category, ...rest } = next;
    setExtraFilters(rest);
    if (nextCategory !== category) setCategory(nextCategory);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setExtraFilters(DEFAULT_FILTERS);
    updateParams({ q: '' }, { replace: true });
  };

  const closeFilters = useCallback(() => setFiltersOpen(false), []);

  // Removable tags for every active (non-default) filter
  const activeTags = [
    extraFilters.priceRange && { key: 'priceRange', label: labelFor(PRICE_RANGES, extraFilters.priceRange) },
    extraFilters.size && { key: 'size', label: `Size ${labelFor(SIZES, extraFilters.size)}` },
    extraFilters.rating && { key: 'rating', label: labelFor(RATINGS, extraFilters.rating) },
    extraFilters.sortBy !== 'newest' && { key: 'sortBy', label: labelFor(SORT_OPTIONS, extraFilters.sortBy) },
  ].filter(Boolean);

  const title = category ? category.charAt(0).toUpperCase() + category.slice(1) : 'All Products';
  useDocumentTitle(searchQuery ? `Search: ${searchQuery}` : title);
  const gridKey = [category, extraFilters.priceRange, extraFilters.size, extraFilters.rating, extraFilters.sortBy, currentPage].join('|');

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
      {/* Header */}
      <div className="mb-6 md:mb-8">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.3em] text-stone-500">The Collection</p>
        <div className="flex items-end justify-between gap-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={title}
              className="font-serif text-3xl font-semibold md:text-5xl"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease }}
            >
              {title}
            </motion.h1>
          </AnimatePresence>
          <p className="pb-1 text-sm text-stone-500 tabular-nums">
            {loading ? '—' : `${filteredProducts.length} item${filteredProducts.length !== 1 ? 's' : ''}`}
          </p>
        </div>
      </div>

      {/* Category tabs */}
      <div className="-mx-4 mb-5 overflow-x-auto px-4 no-scrollbar md:mx-0 md:px-0">
        <div className="flex w-max gap-2" role="tablist" aria-label="Categories">
          {CATEGORIES.map((cat) => {
            const active = category === cat.value;
            return (
              <button
                key={cat.value || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat.value)}
                className={`relative isolate rounded-full px-5 py-2 text-sm font-medium transition-colors duration-300 ${
                  active ? 'text-white' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="shop-category-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-stone-900"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                {!active && <span className="absolute inset-0 -z-10 rounded-full border border-stone-200" />}
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Toolbar: search + filters */}
      <div className="sticky top-16 z-20 -mx-4 mb-4 bg-stone-50/90 px-4 py-3 backdrop-blur-md md:static md:mx-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
        <div className="flex gap-2 md:gap-3">
          <div className="relative flex-1 md:max-w-md">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <input
              type="search"
              placeholder="Search products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 w-full rounded-full border border-stone-200 bg-white pl-11 pr-10 text-sm transition-colors placeholder:text-stone-400 focus:border-stone-900 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            <AnimatePresence>
              {searchQuery && (
                <motion.button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-900"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="relative flex h-11 flex-shrink-0 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-medium transition-colors hover:border-stone-900 active:scale-[0.98] md:ml-auto"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
            </svg>
            <span className="hidden sm:inline">Filter & Sort</span>
            {activeTags.length > 0 && (
              <motion.span
                key={activeTags.length}
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-900 px-1.5 text-[10px] font-semibold text-white"
              >
                {activeTags.length}
              </motion.span>
            )}
          </button>
        </div>

        {/* Active filter tags */}
        <AnimatePresence initial={false}>
          {activeTags.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-2 pt-3">
                <AnimatePresence initial={false}>
                  {activeTags.map((tag) => (
                    <motion.button
                      key={tag.key}
                      layout
                      type="button"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      onClick={() => updateFilters({ ...extraFilters, [tag.key]: DEFAULT_FILTERS[tag.key] })}
                      className="flex items-center gap-1.5 rounded-full bg-stone-900 py-1.5 pl-3 pr-2 text-xs text-white"
                      aria-label={`Remove filter: ${tag.label}`}
                    >
                      {tag.label}
                      <svg className="h-3.5 w-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </motion.button>
                  ))}
                </AnimatePresence>
                <motion.button
                  layout
                  type="button"
                  onClick={clearFilters}
                  className="px-2 py-1.5 text-xs text-stone-500 underline underline-offset-4 hover:text-stone-900"
                >
                  Clear all
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Products */}
      <div className="mt-4 md:mt-8">
        {!loading && filteredProducts.length === 0 ? (
          <motion.div
            className="py-20 text-center"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease }}
          >
            <h3 className="mb-2 font-serif text-2xl">No products found</h3>
            <p className="mb-6 text-stone-600">
              {query ? `Nothing matches "${searchQuery.trim()}".` : 'Try a different category or fewer filters.'}
            </p>
            {(query || activeTags.length > 0) && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-full border border-stone-900 px-6 py-2.5 text-sm font-medium transition-colors hover:bg-stone-900 hover:text-white"
              >
                Clear search & filters
              </button>
            )}
          </motion.div>
        ) : (
          <ProductGrid key={gridKey} products={paginatedProducts} loading={loading} />
        )}
      </div>

      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} />

      <ProductFilters
        isOpen={filtersOpen}
        onClose={closeFilters}
        filters={filters}
        onChange={updateFilters}
        onClear={clearFilters}
        resultCount={filteredProducts.length}
        loading={loading}
      />
    </div>
  );
};

export default Shop;
