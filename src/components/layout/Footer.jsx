import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const STORE_WHATSAPP = '2348052465801';

const FooterLink = ({ to, children }) => (
  <li>
    <Link to={to} className="text-sm text-stone-400 transition-colors hover:text-white">
      {children}
    </Link>
  </li>
);

const WhatsAppIcon = ({ className = 'h-5 w-5' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
);

const Footer = () => {
  const { user } = useAuth();

  return (
    <footer className="mt-20 bg-stone-950 text-white md:mt-28">
      <div className="mx-auto max-w-screen-xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-14 md:px-6 md:pb-8 md:pt-20">
        {/* Top: brand + WhatsApp */}
        <div className="flex flex-col gap-10 border-b border-white/10 pb-12 md:flex-row md:items-end md:justify-between">
          <div className="max-w-md">
            <Link to="/" className="font-serif text-4xl font-semibold tracking-wide md:text-5xl">
              LILUXE
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-stone-400">
              Premium luxe fashion for confident, elegant women. Clothes, bags and shoes, picked with care.
            </p>
          </div>

          <a
            href={`https://wa.me/${STORE_WHATSAPP}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-2xl bg-white/5 p-4 pr-5 ring-1 ring-white/10 transition-colors hover:bg-white/10 md:min-w-80"
          >
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
              <WhatsAppIcon />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-medium">Questions? Chat with us</span>
              <span className="block text-xs text-stone-400">Sizes, orders, delivery — on WhatsApp</span>
            </span>
            <svg className="h-4 w-4 text-stone-400 transition-transform group-hover:translate-x-1 group-hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
            </svg>
          </a>
        </div>

        {/* Links */}
        <div className="grid grid-cols-2 gap-8 py-12 md:grid-cols-3">
          <nav aria-label="Shop">
            <h4 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.25em] text-stone-500">Shop</h4>
            <ul className="space-y-3">
              <FooterLink to="/shop">All products</FooterLink>
              <FooterLink to="/shop?category=clothes">Clothes</FooterLink>
              <FooterLink to="/shop?category=bags">Bags</FooterLink>
              <FooterLink to="/shop?category=shoes">Shoes</FooterLink>
            </ul>
          </nav>

          <nav aria-label="Help">
            <h4 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.25em] text-stone-500">Help</h4>
            <ul className="space-y-3">
              <FooterLink to="/track-order">Track your order</FooterLink>
              <li>
                <a
                  href={`https://wa.me/${STORE_WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-stone-400 transition-colors hover:text-white"
                >
                  Contact us
                </a>
              </li>
            </ul>
          </nav>

          <nav aria-label="Account">
            <h4 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.25em] text-stone-500">Account</h4>
            <ul className="space-y-3">
              {user ? <FooterLink to="/track-order">My orders</FooterLink> : <FooterLink to="/auth">Sign in / Register</FooterLink>}
              <FooterLink to="/wishlist">Saved items</FooterLink>
              <FooterLink to="/cart">Cart</FooterLink>
            </ul>
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col-reverse items-start gap-4 border-t border-white/10 pt-8 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} LILUXE STORE. All rights reserved.</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 text-stone-400 transition-colors hover:text-white"
          >
            Back to top
            <span className="flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-white/20">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18" />
              </svg>
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
