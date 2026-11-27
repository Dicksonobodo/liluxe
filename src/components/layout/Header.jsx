import React, { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { badgePop, ease } from '../ui/motion';
import SearchOverlay from './SearchOverlay';

const Header = ({ cartCount = 0, wishlistCount = 0, user = null, onLogout }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 bg-white border-b border-stone-200 z-30">
      <div className="max-w-screen-xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <img 
              src="/logo.jpeg" 
              alt="LILUXE" 
              className="h-8 md:h-10 w-auto"
            />
            <span className="font-serif text-xl md:text-2xl font-semibold">
              LILUXE STORE
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/shop" className="text-sm uppercase tracking-wider hover:text-stone-600 transition-colors">
              Shop
            </Link>
            <Link to="/shop?category=clothes" className="text-sm uppercase tracking-wider hover:text-stone-600 transition-colors">
              Clothes
            </Link>
            <Link to="/shop?category=bags" className="text-sm uppercase tracking-wider hover:text-stone-600 transition-colors">
              Bags
            </Link>
            <Link to="/shop?category=shoes" className="text-sm uppercase tracking-wider hover:text-stone-600 transition-colors">
              Shoes
            </Link>
            <Link to="/track-order" className="text-sm uppercase tracking-wider hover:text-stone-600 transition-colors">
              Track Order
            </Link>
          </nav>

          {/* Desktop Icons */}
          <div className="hidden md:flex items-center gap-6">
            {/* Search */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="text-stone-600 hover:text-stone-900 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* Wishlist */}
            <Link to="/wishlist" className="relative text-stone-600 hover:text-stone-900 transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {wishlistCount > 0 && (
                <motion.span key={wishlistCount} {...badgePop} className="absolute -top-2 -right-2 bg-stone-900 text-white text-xs font-medium rounded-full h-5 w-5 flex items-center justify-center">
                  {wishlistCount > 9 ? '9+' : wishlistCount}
                </motion.span>
              )}
            </Link>

            {/* Cart */}
            <Link to="/cart" className="relative text-stone-600 hover:text-stone-900 transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {cartCount > 0 && (
                <motion.span key={cartCount} {...badgePop} className="absolute -top-2 -right-2 bg-stone-900 text-white text-xs font-medium rounded-full h-5 w-5 flex items-center justify-center">
                  {cartCount > 9 ? '9+' : cartCount}
                </motion.span>
              )}
            </Link>

            {/* User Menu */}
            {user ? (
              <div className="relative group">
                <button className="text-stone-600 hover:text-stone-900 transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </button>
                
                {/* Dropdown */}
                <div className="absolute right-0 mt-2 w-48 bg-white border border-stone-200 shadow-lg opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 transition-all duration-200 ease-out">
                  <div className="py-2">
                    <button
                      onClick={() => navigate('/track-order')}
                      className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-50"
                    >
                      My Orders
                    </button>
                    {user.role === 'admin' && (
                      <Link to="/admin" className="block px-4 py-2 text-sm hover:bg-stone-50">
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      onClick={onLogout}
                      className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-50"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Link to="/auth" className="text-sm uppercase tracking-wider hover:text-stone-600 transition-colors">
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Right Icons */}
          <div className="md:hidden flex items-center gap-3">
            {/* Wishlist - Mobile
            <Link to="/wishlist" className="relative text-stone-600 hover:text-stone-900 transition-colors">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {wishlistCount > 0 && (
                <motion.span key={wishlistCount} {...badgePop} className="absolute -top-2 -right-2 bg-stone-900 text-white text-xs font-medium rounded-full h-5 w-5 flex items-center justify-center">
                  {wishlistCount > 9 ? '9+' : wishlistCount}
                </motion.span>
              )}
            </Link> */}

            {/* Search - Mobile */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="text-stone-600 hover:text-stone-900 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* Track Order - Mobile (Cart lives in the bottom nav on mobile) */}
            <Link
              to="/track-order"
              aria-label="Track order"
              title="Track order"
              className="text-stone-600 hover:text-stone-900 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
              </svg>
            </Link>

            {/* Profile/Sign In Icon - Mobile Only */}
            {user ? (
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="p-1 hover:bg-stone-100 rounded-full transition-colors relative"
                title={user.name || 'Account'}
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>

                {/* Mobile Dropdown */}
                <AnimatePresence>
                {showDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease }}
                    className="absolute right-0 mt-2 w-48 bg-white border border-stone-200 shadow-lg z-50 origin-top-right"
                  >
                    <div className="py-2">
                      <button
                        onClick={() => {
                          setShowDropdown(false);
                          navigate('/track-order');
                        }}
                        className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-50"
                      >
                        My Orders
                      </button>
                      {user.role === 'admin' && (
                        <button
                          onClick={() => {
                            setShowDropdown(false);
                            navigate('/admin');
                          }}
                          className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-50"
                        >
                          Admin Dashboard
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setShowDropdown(false);
                          onLogout();
                        }}
                        className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-50"
                      >
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
                </AnimatePresence>
              </button>
            ) : (
              <Link to="/auth" className="p-1 hover:bg-stone-100 rounded-full transition-colors" title="Sign In">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-stone-900"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease }}
            className="md:hidden overflow-hidden"
          >
          <div className="border-t border-stone-200 py-4 space-y-4">
            <Link
              to="/shop"
              className="block text-sm uppercase tracking-wider"
              onClick={() => setMobileMenuOpen(false)}
            >
              Shop All
            </Link>
            <Link
              to="/shop?category=clothes"
              className="block text-sm uppercase tracking-wider"
              onClick={() => setMobileMenuOpen(false)}
            >
              Clothes
            </Link>
            <Link
              to="/shop?category=bags"
              className="block text-sm uppercase tracking-wider"
              onClick={() => setMobileMenuOpen(false)}
            >
              Bags
            </Link>
            <Link
              to="/shop?category=shoes"
              className="block text-sm uppercase tracking-wider"
              onClick={() => setMobileMenuOpen(false)}
            >
              Shoes
            </Link>
            <Link
              to="/track-order"
              className="block text-sm uppercase tracking-wider"
              onClick={() => setMobileMenuOpen(false)}
            >
              Track Order
            </Link>
            
            {!user && (
              <Link
                to="/auth"
                className="block text-sm uppercase tracking-wider"
                onClick={() => setMobileMenuOpen(false)}
              >
                Sign In
              </Link>
            )}
          </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      <SearchOverlay isOpen={searchOpen} onClose={closeSearch} />
    </header>
  );
};

export default Header;