import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ease } from './components/ui/motion';
import { ToastProvider } from './components/ui';
import AuthProvider from './context/AuthProvider';
import CartProvider from './context/CartProvider';
import WishlistProvider from './context/WishlistProvider';
import ProtectedRoute from './components/ProtectedRoute';
import { Header, Footer, BottomNav } from './components/layout';
import AdminLayout from './components/layout/AdminLayout';
import PageLoader from './components/PageLoader';
import ScrollToTop from './components/common/ScrollToTop';
import { useAuth } from './hooks/useAuth';
import { useCart } from './hooks/useCart';
import { useWishlist } from './hooks/useWishlist';

// Customer Pages
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import OrderTracking from './pages/OrderTracking';
import Auth from './pages/Auth';
import Wishlist from './pages/Wishlist';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts from './pages/admin/AdminProducts';
import ProductForm from './pages/admin/ProductForm';
import AdminOrders from './pages/admin/AdminOrders';
import AdminReviews from './pages/admin/AdminReviews';
import AdminSettings from './pages/admin/AdminSettings';

function CustomerLayout() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const location = useLocation();

  // Focused pages (finishing a purchase or signing in) don't need the footer
  const { pathname } = location;
  const showFooter = !(pathname === '/checkout' || pathname === '/auth' || pathname.startsWith('/order-success'));

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        user={user}
        onLogout={logout}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />
      <motion.main
        key={location.pathname}
        className="flex-1"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease }}
      >
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success/:orderId" element={<OrderSuccess />} />
          <Route path="/track-order" element={<OrderTracking />} />
          <Route path="/auth" element={<Auth />} />
        </Routes>
      </motion.main>
      {showFooter && <Footer />}
      {/* With the footer showing, it leaves room for the mobile nav itself (keeps its dark background to the bottom) */}
      <BottomNav cartCount={cartCount} wishlistCount={wishlistCount} spacer={!showFooter} />
    </div>
  );
}

function App() {
  const [initialLoading, setInitialLoading] = useState(true);

  // Keep the splash up long enough for its intro to play and the brand fonts to load,
  // while the app mounts underneath so data starts fetching straight away.
  useEffect(() => {
    let cancelled = false;
    const minDelay = new Promise((resolve) => setTimeout(resolve, 1600));
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const maxDelay = new Promise((resolve) => setTimeout(resolve, 3500));

    Promise.race([Promise.all([minDelay, fontsReady]), maxDelay]).then(() => {
      if (!cancelled) setInitialLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Lock scrolling while the splash covers the page
  useEffect(() => {
    if (!initialLoading) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [initialLoading]);

  return (
    <MotionConfig reducedMotion="user">
      {/* Splash lifts away like a curtain to reveal the app underneath */}
      <AnimatePresence>{initialLoading && <PageLoader key="loader" />}</AnimatePresence>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <BrowserRouter>
                <Routes>
                  {/* Customer Routes */}
                  <Route path="/*" element={<CustomerLayout />} />

                  {/* Admin Routes */}
                  <Route
                    path="/admin/*"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<AdminDashboard />} />
                    <Route path="products" element={<AdminProducts />} />
                    <Route path="products/new" element={<ProductForm />} />
                    <Route path="products/edit/:id" element={<ProductForm />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="reviews" element={<AdminReviews />} />
                    <Route path="settings" element={<AdminSettings />} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

export default App;