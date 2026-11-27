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
            <motion.div variants={fadeUp}>
              <Link to="/shop">
                <Button variant="primary" size="lg">
                  Shop Collection
                </Button>
              </Link>
            </motion.div>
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
      <section className="bg-stone-50 py-16 md:py-24">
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