import React, { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import ProductGrid from '../components/product/ProductGrid';
import { useProducts } from '../hooks/useProducts';
import { Button } from '../components/ui';
import Reveal from '../components/ui/Reveal';
import { fadeUp, stagger } from '../components/ui/motion';

const CATEGORIES = [
  { value: 'clothes', label: 'Clothes', tagline: 'Dresses, sets & everyday luxe' },
  { value: 'bags', label: 'Bags', tagline: 'Totes, minis & evening bags' },
  { value: 'shoes', label: 'Shoes', tagline: 'Heels, flats & slides' },
];

const CategoryCard = ({ category, image, count, index }) => {
  const [loaded, setLoaded] = useState(false);

  // Catches photos that were already cached and finished loading before React attached onLoad
  const imgRef = useCallback((img) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <Link
      to={`/shop?category=${category.value}`}
      className="group relative isolate block aspect-[3/4] w-[78%] flex-shrink-0 snap-center overflow-hidden rounded-3xl bg-stone-200 sm:w-[45%] md:w-auto"
    >
      {/* Photo */}
      <img
        ref={imgRef}
        src={image}
        alt=""
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1200ms] ease-out group-hover:scale-105 ${
          loaded ? 'scale-100 opacity-100' : 'scale-110 opacity-0'
        }`}
      />
      {!loaded && <span className="absolute inset-0 animate-pulse bg-gradient-to-br from-stone-200 via-stone-300/60 to-stone-200" />}

      {/* Readability gradient */}
      <span className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-stone-950/15 to-transparent transition-opacity duration-500 group-hover:opacity-90" />

      {/* Index + count */}
      <span className="absolute inset-x-5 top-5 flex items-center justify-between text-white md:inset-x-6 md:top-6">
        <span className="font-serif text-sm italic opacity-80">0{index + 1}</span>
        {count !== null && count > 0 && (
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium tracking-wide backdrop-blur-md">
            {count} piece{count !== 1 ? 's' : ''}
          </span>
        )}
      </span>

      {/* Title + action */}
      <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white md:inset-x-6 md:bottom-6">
        <span>
          <span className="block font-serif text-3xl font-semibold leading-none md:text-4xl">{category.label}</span>
          <span className="mt-2 block text-sm text-white/80">{category.tagline}</span>
        </span>
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-white text-stone-900 shadow-lg transition-transform duration-500 ease-out group-hover:-rotate-45 group-active:scale-90">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
          </svg>
        </span>
      </span>
      <span className="sr-only">Shop {category.label}</span>
    </Link>
  );
};

const Home = () => {
  const { products, loading } = useProducts({ sortBy: 'newest' });
  const featuredProducts = products.slice(0, 4); // Show only 4 products

  // Category background images from Firebase Storage
  const categoryImages = {
    clothes: "https://firebasestorage.googleapis.com/v0/b/liluxe-9c1b0.firebasestorage.app/o/categories%2Fnewcloth.webp?alt=media&token=7684a1f2-aba1-460b-96c2-4cfb009d6f52",
    bags: "https://firebasestorage.googleapis.com/v0/b/liluxe-9c1b0.firebasestorage.app/o/categories%2Fnewnewbag.jpg?alt=media&token=044ae65d-16fd-41cc-928d-02ae0dd2416a",
    shoes: "https://firebasestorage.googleapis.com/v0/b/liluxe-9c1b0.firebasestorage.app/o/categories%2Fhershoe.jpg?alt=media&token=c7d490a4-a265-42af-be39-52a08d030d51"
  };


  return (
    <div>
      {/* Hero Section */}
      <section className="relative h-[60vh] md:h-[80vh] bg-stone-100 flex items-center">
        <div className="max-w-screen-xl mx-auto px-4 md:px-6 w-full">
          <motion.div
            className="max-w-2xl"
            initial="hidden"
            animate="visible"
            variants={stagger(0.12, 0.15)}
          >
            <motion.h1 variants={fadeUp} className="font-serif text-4xl md:text-6xl lg:text-7xl font-semibold mb-6 leading-tight">
              Luxury Fashion,<br />Redefined
            </motion.h1>
            <motion.p variants={fadeUp} className="text-lg md:text-xl text-stone-600 mb-8 leading-relaxed">
              Discover timeless pieces crafted with precision and elegance for the modern individual.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                to="/shop"
                className="group inline-flex items-center gap-3 rounded-full bg-stone-900 py-2 pl-6 pr-2 text-sm font-medium text-white transition-colors hover:bg-stone-800 active:scale-[0.98]"
              >
                Shop now
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-stone-900 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-rotate-45">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                  </svg>
                </span>
              </Link>
              <a
                href="#new-arrivals"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-sm font-medium text-stone-700 underline decoration-stone-300 underline-offset-[6px] transition-colors hover:text-stone-900 hover:decoration-stone-900"
              >
                See new arrivals
              </a>
            </motion.div>

            {/* Reassurance - only claims that are true for this store */}
            <motion.ul variants={fadeUp} className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs text-stone-500">
              <li className="flex items-center gap-2">
                <svg className="h-4 w-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
                </svg>
                Orders confirmed on WhatsApp
              </li>
              <li className="flex items-center gap-2">
                <svg className="h-4 w-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                </svg>
                <Link to="/track-order" className="hover:text-stone-900 hover:underline underline-offset-4">Track every order</Link>
              </li>
            </motion.ul>
          </motion.div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-screen-xl py-16 md:px-6 md:py-24">
        <Reveal className="mb-8 flex items-end justify-between gap-4 px-4 md:mb-12 md:px-0">
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.3em] text-stone-500">Shop by category</p>
            <h2 className="font-serif text-3xl font-semibold md:text-4xl">Find your piece</h2>
          </div>
          <Link to="/shop" className="pb-1 text-sm text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline">
            View all
          </Link>
        </Reveal>

        {/* Mobile: swipeable row with a peek of the next card. Desktop: three columns.
            Cards stay visible at all times - fading whole cards in left them blank on some phones;
            only the photo itself fades in once it has loaded. */}
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 no-scrollbar md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
          {CATEGORIES.map((category, i) => (
            <CategoryCard
              key={category.value}
              index={i}
              category={category}
              image={categoryImages[category.value]}
              count={loading ? null : products.filter((p) => p.category === category.value).length}
            />
          ))}
        </div>
      </section>

      {/* New Arrivals Section */}
      <section id="new-arrivals" className="scroll-mt-20 bg-stone-50 py-16 md:py-24">
        <div className="max-w-screen-xl mx-auto px-4 md:px-6">
          <Reveal className="flex items-center justify-between mb-8 md:mb-12">
            <div>
              <h2 className="font-serif text-3xl md:text-4xl font-semibold mb-2">
                New Arrivals
              </h2>
              <p className="text-stone-600">Fresh pieces, just landed</p>
            </div>
            <Link to="/shop">
              <Button variant="ghost">
                View All
              </Button>
            </Link>
          </Reveal>

          <ProductGrid products={featuredProducts} loading={loading} />
        </div>
      </section>

      {/* About Section */}
      <section className="max-w-screen-xl mx-auto px-4 md:px-6 py-16 md:py-24">
        <Reveal className="max-w-3xl mx-auto text-center">
          <h2 className="font-serif text-3xl md:text-5xl font-semibold mb-6">
            About LILUXE
          </h2>
          <p className="text-lg text-stone-600 leading-relaxed mb-8">
            We believe in empowering women through premium luxe fashion that embodies confidence, elegance, and soft-life sophistication. From premium fabrics to meticulous attention to detail, LILUXE represents the pinnacle of modern luxury.
          </p>
          <Link to="/shop">
            <Button variant="secondary">
              Explore Our Story
            </Button>
          </Link>
        </Reveal>
      </section>
    </div>
  );
};

export default Home;