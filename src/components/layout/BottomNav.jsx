import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { badgePop, ease } from '../ui/motion';

const Icon = ({ d }) => (
  <svg className="w-[22px] h-[22px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  home: 'm2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25',
  shop: 'M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z',
  saved: 'M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z',
  cart: 'M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z',
};

const NavItem = ({ to, icon, label, count = 0, isActive }) => (
  <Link
    to={to}
    aria-label={count > 0 ? `${label} (${count})` : label}
    aria-current={isActive ? 'page' : undefined}
    className={`relative isolate flex h-12 items-center justify-center rounded-full outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-stone-900/30 ${
      isActive ? 'text-white' : 'text-stone-500 active:text-stone-900'
    }`}
  >
    {/* Active pill - slides between tabs */}
    {isActive && (
      <motion.span
        layoutId="bottom-nav-active"
        className="absolute inset-0 -z-10 rounded-full bg-stone-900 shadow-[0_4px_14px_rgba(28,25,23,0.25)]"
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      />
    )}

    <motion.span whileTap={{ scale: 0.88 }} className="flex items-center">
      {/* Icon + badge */}
      <span className="relative">
        <Icon d={icon} />
        {count > 0 && (
          <motion.span
            key={count}
            {...badgePop}
            className={`absolute -top-1.5 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none ring-2 transition-colors duration-300 ${
              isActive ? 'bg-white text-stone-900 ring-stone-900' : 'bg-stone-900 text-white ring-white'
            }`}
          >
            {count > 9 ? '9+' : count}
          </motion.span>
        )}
      </span>

      {/* Label - only shown on the active tab */}
      <AnimatePresence initial={false}>
        {isActive && (
          <motion.span
            initial={{ width: 0, opacity: 0, marginLeft: 0 }}
            animate={{ width: 'auto', opacity: 1, marginLeft: count > 0 ? 10 : 6 }}
            exit={{ width: 0, opacity: 0, marginLeft: 0 }}
            transition={{ duration: 0.3, ease }}
            className="overflow-hidden whitespace-nowrap text-[12px] font-medium tracking-wide"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.span>
  </Link>
);

const BottomNav = ({ cartCount = 0, wishlistCount = 0, spacer = true }) => {
  const { pathname } = useLocation();

  const items = [
    { to: '/', icon: ICONS.home, label: 'Home', active: pathname === '/' },
    { to: '/shop', icon: ICONS.shop, label: 'Shop', active: pathname.startsWith('/shop') || pathname.startsWith('/product') },
    { to: '/wishlist', icon: ICONS.saved, label: 'Saved', count: wishlistCount, active: pathname.startsWith('/wishlist') },
    { to: '/cart', icon: ICONS.cart, label: 'Cart', count: cartCount, active: pathname.startsWith('/cart') },
  ];

  return (
    <>
      {/* Spacer so page content isn't hidden behind the floating nav */}
      {spacer && <div className="md:hidden h-[calc(5.5rem+env(safe-area-inset-bottom))]" aria-hidden="true" />}

      {/* Bottom Navigation - Mobile Only */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 z-40 mx-auto w-[calc(100%-2rem)] max-w-sm md:hidden bottom-[calc(0.75rem+env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-4 gap-1 rounded-full border border-stone-200/70 bg-white/85 p-1.5 shadow-[0_10px_40px_-10px_rgba(28,25,23,0.25),0_2px_6px_rgba(28,25,23,0.06)] backdrop-blur-xl backdrop-saturate-150">
          {items.map((item) => (
            <NavItem key={item.to} {...item} isActive={item.active} />
          ))}
        </div>
      </nav>
    </>
  );
};

export default BottomNav;
