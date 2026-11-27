import React, { useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useProduct } from '../hooks/useProducts';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import SizeSelector from '../components/product/SizeSelector';
import ProductGallery from '../components/product/ProductGallery';
import RelatedProducts from '../components/product/RelatedProducts';
import ReviewForm from '../components/product/ReviewForm';
import ReviewList from '../components/product/ReviewList';
import StickyActionBar from '../components/common/StickyActionBar';
import Skeleton from '../components/ui/Skeleton';
import { Button, useToast } from '../components/ui';
import { ease, fadeUp, stagger } from '../components/ui/motion';
import { formatNaira } from '../utils/format';

const Stars = ({ value, className = 'h-4 w-4' }) => (
  <span className="flex items-center">
    {[...Array(5)].map((_, i) => (
      <svg key={i} className={`${className} ${i < Math.round(value) ? 'text-amber-500' : 'text-stone-300'}`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ))}
  </span>
);

const Perk = ({ icon, children }) => (
  <li className="flex items-start gap-3">
    <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-stone-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
    </svg>
    <span>{children}</span>
  </li>
);

const DetailSkeleton = () => (
  <div className="mx-auto max-w-screen-xl px-4 py-6 md:px-6 md:py-12">
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
      <Skeleton className="-mx-4 aspect-[4/5] md:mx-0 md:rounded-2xl" />
      <div className="space-y-4 md:pt-4">
        <Skeleton variant="text" className="h-3 w-24" />
        <Skeleton variant="text" className="h-8 w-3/4" />
        <Skeleton variant="text" className="h-4 w-32" />
        <Skeleton variant="text" className="h-7 w-28" />
        <div className="flex gap-2 pt-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="circular" className="h-11 w-11" />
          ))}
        </div>
        <Skeleton className="mt-6 h-14 w-full rounded-full" />
      </div>
    </div>
  </div>
);

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { product, loading } = useProduct(id);

  useDocumentTitle(product?.name);

  if (loading) return <DetailSkeleton />;

  if (!product) {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-24 text-center">
        <h2 className="mb-3 font-serif text-3xl">Product not found</h2>
        <p className="mb-8 text-stone-600">It may have sold out or been removed.</p>
        <Button className="rounded-full" onClick={() => navigate('/shop')}>
          Back to Shop
        </Button>
      </div>
    );
  }

  // Keyed so size/colour/quantity reset when moving to another product
  return <ProductView key={product.id} product={product} />;
};

const ProductView = ({ product }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState('');
  const [reviewRefresh, setReviewRefresh] = useState(0);

  const sizeRef = useRef(null);
  const ctaRef = useRef(null);
  const ctaInView = useInView(ctaRef, { margin: '0px 0px -80px 0px' });

  const isWishlisted = isInWishlist(product.id);
  const sizes = product.sizes || [];
  const totalStock = sizes.reduce((sum, s) => sum + (s.stock || 0), 0);
  const isOutOfStock = totalStock === 0;
  const maxQuantity = sizes.find((s) => s.size === selectedSize)?.stock || 1;
  const rating = Number(product.averageRating) || 0;

  const requireSize = () => {
    if (selectedSize) return true;
    setSizeError('Please select a size');
    sizeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  };

  const handleAddToCart = () => {
    if (!requireSize()) return;
    addToCart(product, selectedSize, quantity, selectedColor);
    toast.success(`Added ${quantity} item${quantity > 1 ? 's' : ''} to cart!`);
  };

  const handleBuyNow = () => {
    if (!requireSize()) return;
    addToCart(product, selectedSize, quantity, selectedColor);
    navigate('/checkout');
  };

  const handleToggleWishlist = () => {
    toggleWishlist(product.id);
    toast.success(isWishlisted ? 'Removed from saved' : 'Added to saved!');
  };

  return (
    <div className="mx-auto max-w-screen-xl px-4 pb-8 md:px-6 md:pb-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 py-4 text-xs text-stone-500 md:py-6" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 hover:text-stone-900">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
          </svg>
          Back
        </button>
        <span className="text-stone-300">/</span>
        <Link to="/shop" className="hover:text-stone-900">Shop</Link>
        <span className="text-stone-300">/</span>
        <Link to={`/shop?category=${product.category}`} className="capitalize hover:text-stone-900">
          {product.category}
        </Link>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
        {/* Photos */}
        <ProductGallery images={product.images} name={product.name} />

        {/* Info */}
        <motion.div
          className="md:sticky md:top-28 md:self-start"
          initial="hidden"
          animate="visible"
          variants={stagger(0.06, 0.05)}
        >
          <motion.p variants={fadeUp} className="mb-2 text-[11px] font-medium uppercase tracking-[0.25em] text-stone-500">
            {product.category}
          </motion.p>

          <motion.h1 variants={fadeUp} className="mb-3 font-serif text-3xl font-semibold leading-tight md:text-4xl">
            {product.name}
          </motion.h1>

          <motion.a
            variants={fadeUp}
            href="#reviews"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="mb-5 inline-flex items-center gap-2 text-sm text-stone-600 hover:text-stone-900"
          >
            <Stars value={rating} />
            {product.reviewCount > 0 ? (
              <span className="underline-offset-4 hover:underline">
                {rating.toFixed(1)} · {product.reviewCount} review{product.reviewCount !== 1 ? 's' : ''}
              </span>
            ) : (
              <span className="text-stone-500">No reviews yet</span>
            )}
          </motion.a>

          <motion.div variants={fadeUp} className="mb-8 flex items-center gap-3">
            <p className="text-2xl font-semibold tabular-nums md:text-3xl">{formatNaira(product.price)}</p>
            {isOutOfStock && (
              <span className="rounded-full bg-stone-900 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-white">Sold out</span>
            )}
          </motion.div>

          {/* Colour */}
          {product.colors?.length > 0 && (
            <motion.div variants={fadeUp} className="mb-6">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">
                Colour
                {selectedColor && <span className="ml-2 normal-case tracking-normal text-stone-900">{selectedColor}</span>}
              </p>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((color) => {
                  const active = selectedColor === color.name;
                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(active ? '' : color.name)}
                      aria-label={color.name}
                      aria-pressed={active}
                      title={color.name}
                      className={`h-9 w-9 rounded-full border border-stone-200 transition-all duration-200 ${
                        active ? 'scale-110 ring-2 ring-stone-900 ring-offset-2' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Size */}
          <motion.div variants={fadeUp} ref={sizeRef} className="mb-6 scroll-mt-32">
            <SizeSelector
              sizes={sizes}
              selectedSize={selectedSize}
              onSelectSize={(size) => {
                setSelectedSize(size);
                setSizeError('');
                setQuantity(1);
              }}
              error={sizeError}
            />
          </motion.div>

          {/* Quantity */}
          <motion.div variants={fadeUp} className="mb-8">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">Quantity</p>
            <div className="inline-flex items-center gap-1 rounded-full bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" d="M5 12h14" />
                </svg>
              </button>
              <span className="w-8 text-center text-sm font-medium tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                disabled={quantity >= maxQuantity}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" d="M12 5v14M5 12h14" />
                </svg>
              </button>
            </div>
          </motion.div>

          {/* Actions */}
          <motion.div variants={fadeUp} ref={ctaRef} className="space-y-3">
            <div className="flex gap-3">
              <Button
                variant="primary"
                size="lg"
                className="flex-1 rounded-full"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
              >
                {isOutOfStock ? 'Sold out' : 'Add to Cart'}
              </Button>
              <motion.button
                type="button"
                onClick={handleToggleWishlist}
                whileTap={{ scale: 0.88 }}
                aria-label={isWishlisted ? 'Remove from saved' : 'Save for later'}
                aria-pressed={isWishlisted}
                className={`flex h-[60px] w-[60px] flex-shrink-0 items-center justify-center rounded-full border transition-colors ${
                  isWishlisted ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 text-stone-700 hover:border-stone-900'
                }`}
              >
                <motion.svg
                  key={isWishlisted ? 'on' : 'off'}
                  initial={{ scale: isWishlisted ? 0.5 : 1 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill={isWishlisted ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                </motion.svg>
              </motion.button>
            </div>
            {!isOutOfStock && (
              <Button variant="secondary" size="lg" className="w-full rounded-full" onClick={handleBuyNow}>
                Buy Now
              </Button>
            )}
          </motion.div>

          {/* Description */}
          {product.description && (
            <motion.div variants={fadeUp} className="mt-10 border-t border-stone-200 pt-8">
              <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">Details</h2>
              <p className="whitespace-pre-line leading-relaxed text-stone-700">{product.description}</p>
            </motion.div>
          )}

          {/* Perks */}
          <motion.ul variants={fadeUp} className="mt-8 space-y-3 rounded-2xl bg-stone-100/70 p-5 text-sm text-stone-600">
            <Perk icon="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12">
              Delivery fee calculated at checkout
            </Perk>
            {!user && (
              <Perk icon="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z">
                <Link to="/auth" className="font-medium text-stone-900 underline underline-offset-4">Create an account</Link> to track your orders
              </Perk>
            )}
            <Perk icon="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z M6 6h.008v.008H6V6Z">
              Registered customers get access to exclusive discounts
            </Perk>
          </motion.ul>
        </motion.div>
      </div>

      {/* Reviews */}
      <section id="reviews" className="mt-16 scroll-mt-24 border-t border-stone-200 pt-10 md:mt-20 md:pt-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12">
          <div>
            <h2 className="mb-6 font-serif text-2xl font-semibold md:text-3xl">
              Customer Reviews
              {product.reviewCount > 0 && <span className="ml-2 text-stone-400">({product.reviewCount})</span>}
            </h2>
            <ReviewList productId={product.id} refreshTrigger={reviewRefresh} />
          </div>
          <ReviewForm
            productId={product.id}
            onReviewSubmitted={() => {
              setReviewRefresh((prev) => prev + 1);
              // Reload shortly after so the new average rating shows
              setTimeout(() => window.location.reload(), 1000);
            }}
          />
        </div>
      </section>

      {/* More from this category */}
      <div className="mt-16 md:mt-20">
        <RelatedProducts category={product.category} excludeIds={[product.id]} />
      </div>

      {/* Room for the mobile sticky bar */}
      <div className="h-16 md:hidden" />

      {/* Mobile: keep Add to Cart in reach once the main button scrolls away */}
      <StickyActionBar show={!ctaInView && !isOutOfStock}>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-stone-500">
            {selectedSize ? `Size ${selectedSize}${selectedColor ? ` · ${selectedColor}` : ''}` : product.name}
          </p>
          <p className="text-sm font-semibold tabular-nums">{formatNaira(product.price * quantity)}</p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.button
            key={selectedSize ? 'add' : 'pick'}
            type="button"
            onClick={handleAddToCart}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15, ease }}
            className="rounded-full bg-stone-900 px-5 py-3 text-sm font-medium text-white active:scale-[0.97]"
          >
            {selectedSize ? 'Add to Cart' : 'Choose size'}
          </motion.button>
        </AnimatePresence>
      </StickyActionBar>
    </div>
  );
};

export default ProductDetail;
