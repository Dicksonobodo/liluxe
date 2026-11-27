import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import CartItem from '../components/cart/CartItem';
import ConfirmModal from '../components/ui/ConfirmModal';
import AnimatedPrice from '../components/ui/AnimatedPrice';
import RelatedProducts from '../components/product/RelatedProducts';
import StickyActionBar from '../components/common/StickyActionBar';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui';
import { ease, fadeUp, stagger } from '../components/ui/motion';

const itemKey = (item) => `${item.id}-${item.selectedSize}-${item.selectedColor || ''}`;

const Perk = ({ icon, children }) => (
  <li className="flex items-start gap-3">
    <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-white text-stone-700">
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
        <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
      </svg>
    </span>
    <span className="leading-relaxed">{children}</span>
  </li>
);

const EmptyCart = () => (
  <motion.div
    className="mx-auto max-w-md px-4 py-20 text-center md:py-28"
    initial="hidden"
    animate="visible"
    variants={stagger(0.08)}
  >
    <motion.div variants={fadeUp} className="relative mx-auto mb-8 h-28 w-28">
      <span className="absolute inset-0 rounded-full bg-stone-100" />
      <motion.svg
        className="absolute inset-0 m-auto h-12 w-12 text-stone-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.2}
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
      </motion.svg>
    </motion.div>
    <motion.p variants={fadeUp} className="mb-3 text-[11px] font-medium uppercase tracking-[0.3em] text-stone-500">
      Your bag
    </motion.p>
    <motion.h1 variants={fadeUp} className="mb-4 font-serif text-3xl font-semibold md:text-4xl">
      Nothing in here yet
    </motion.h1>
    <motion.p variants={fadeUp} className="mb-10 text-stone-600">
      Pieces you add will wait for you here until you're ready to check out.
    </motion.p>
    <motion.div variants={fadeUp} className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
      <Link to="/shop">
        <Button variant="primary" size="lg" className="rounded-full">
          Start Shopping
        </Button>
      </Link>
      <Link to="/wishlist" className="px-4 py-3 text-sm text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline">
        View saved items
      </Link>
    </motion.div>
  </motion.div>
);

const Cart = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, cartCount, cartTotal, updateQuantity, removeFromCart, clearCart } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);
  const checkoutRef = useRef(null);
  const checkoutInView = useInView(checkoutRef, { margin: '0px 0px -80px 0px' });

  useDocumentTitle('Cart');

  if (cart.length === 0) return <EmptyCart />;

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-8 md:px-6 md:py-12">
      {/* Header */}
      <motion.div
        className="mb-8 flex items-end justify-between gap-4 border-b border-stone-200 pb-6 md:mb-10"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.3em] text-stone-500">Your bag</p>
          <h1 className="font-serif text-3xl font-semibold md:text-4xl">Shopping Cart</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-stone-500">
            {cartCount} item{cartCount !== 1 ? 's' : ''}
          </span>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="text-sm text-stone-500 underline-offset-4 transition-colors hover:text-red-600 hover:underline"
          >
            Clear
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-12">
        {/* Items */}
        <ul className="lg:col-span-2">
          <AnimatePresence initial={false}>
            {cart.map((item, i) => (
              <motion.li
                key={itemKey(item)}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease, delay: Math.min(i, 6) * 0.05 } }}
                exit={{ opacity: 0, x: -40, transition: { duration: 0.25, ease } }}
                transition={{ layout: { duration: 0.35, ease } }}
                className="border-b border-stone-200 py-6 first:pt-0 last:border-b-0"
              >
                <CartItem item={item} onUpdateQuantity={updateQuantity} onRemove={removeFromCart} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {/* Order summary */}
        <motion.aside
          className="lg:sticky lg:top-28 lg:self-start"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease, delay: 0.15 }}
        >
          <div className="rounded-2xl bg-stone-100/70 p-6 md:p-8">
            <h2 className="mb-6 font-serif text-xl font-semibold">Order Summary</h2>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-stone-600">Subtotal ({cartCount})</dt>
                <dd className="font-medium">
                  <AnimatedPrice value={cartTotal} />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-stone-600">Shipping</dt>
                <dd className="text-stone-500">Calculated at checkout</dd>
              </div>
            </dl>

            <div className="my-6 h-px bg-stone-200" />

            <div className="mb-6 flex items-baseline justify-between">
              <span className="font-medium">Total</span>
              <AnimatedPrice value={cartTotal} className="font-serif text-2xl font-semibold" />
            </div>

            <Button
              ref={checkoutRef}
              variant="primary"
              size="lg"
              className="group w-full rounded-full"
              onClick={() => navigate('/checkout')}
            >
              Checkout
              <svg className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </Button>

            <Link
              to="/shop"
              className="mt-3 block py-2 text-center text-sm text-stone-600 underline-offset-4 transition-colors hover:text-stone-900 hover:underline"
            >
              Continue shopping
            </Link>

            <ul className="mt-6 space-y-3 border-t border-stone-200 pt-6 text-sm text-stone-600">
              <Perk icon="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z">
                Secure checkout
              </Perk>
              {!user && (
                <Perk icon="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z">
                  <Link to="/auth" className="font-medium text-stone-900 underline underline-offset-4">
                    Create an account
                  </Link>{' '}
                  to track your orders
                </Perk>
              )}
              <Perk icon="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z M6 6h.008v.008H6V6Z">
                Registered customers get access to exclusive discounts
              </Perk>
            </ul>
          </div>
        </motion.aside>
      </div>

      {/* Suggestions based on what's in the cart */}
      <div className="mt-16 md:mt-20">
        <RelatedProducts category={cart[cart.length - 1]?.category} excludeIds={cart.map((item) => item.id)} />
      </div>

      {/* Room for the mobile checkout bar */}
      <div className="h-16 md:hidden" />

      {/* Mobile: checkout always in reach until the summary's own button is on screen */}
      <StickyActionBar show={!checkoutInView}>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-stone-500">
            Total · {cartCount} item{cartCount !== 1 ? 's' : ''}
          </p>
          <AnimatedPrice value={cartTotal} className="text-sm font-semibold" />
        </div>
        <button
          type="button"
          onClick={() => navigate('/checkout')}
          className="flex items-center gap-1.5 rounded-full bg-stone-900 px-5 py-3 text-sm font-medium text-white active:scale-[0.97]"
        >
          Checkout
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
          </svg>
        </button>
      </StickyActionBar>

      <ConfirmModal
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clearCart();
          setConfirmClear(false);
        }}
        title="Clear your cart?"
        message="All items will be removed from your cart. This can't be undone."
        confirmText="Clear cart"
        danger
      />
    </div>
  );
};

export default Cart;
