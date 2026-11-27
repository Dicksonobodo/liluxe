import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ease } from '../ui/motion';

const ZOOM = 2.5;

const Arrow = ({ dir, onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={dir === 'prev' ? 'Previous photo' : 'Next photo'}
    className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-sm backdrop-blur-sm transition hover:bg-white ${className}`}
  >
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d={dir === 'prev' ? 'M15.75 19.5 8.25 12l7.5-7.5' : 'm8.25 4.5 7.5 7.5-7.5 7.5'} />
    </svg>
  </button>
);

/* ---------- Full-screen viewer: swipe between photos, tap to zoom, drag to pan ---------- */
const Lightbox = ({ images, name, startIndex, onClose }) => {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const count = images.length;

  const go = useCallback(
    (step) => {
      setZoomed(false);
      setIndex((i) => (i + step + count) % count);
    },
    [count]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [go, onClose]);

  const panX = typeof window !== 'undefined' ? window.innerWidth * ((ZOOM - 1) / 2) : 0;
  const panY = typeof window !== 'undefined' ? window.innerHeight * ((ZOOM - 1) / 2) : 0;

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex flex-col bg-white"
      role="dialog"
      aria-modal="true"
      aria-label={`${name} photos`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-4 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <span className="text-sm tabular-nums text-stone-500">
          {index + 1} / {count}
        </span>
        <span className="hidden text-xs text-stone-400 md:block">{zoomed ? 'Drag to look around · click to zoom out' : 'Click to zoom'}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-900 transition-colors hover:bg-stone-200"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Photo */}
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={index}
            src={images[index]}
            alt={`${name} – photo ${index + 1}`}
            draggable={false}
            className={`absolute inset-0 m-auto h-full w-full select-none object-contain ${zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
            style={{ touchAction: 'none' }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: zoomed ? ZOOM : 1, ...(zoomed ? {} : { x: 0, y: 0 }) }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease }}
            drag={zoomed ? true : count > 1 ? 'x' : false}
            dragConstraints={zoomed ? { left: -panX, right: panX, top: -panY, bottom: panY } : { left: 0, right: 0 }}
            dragElastic={zoomed ? 0.1 : 0.5}
            onDragEnd={(_, info) => {
              if (zoomed) return;
              if (info.offset.x < -70 || info.velocity.x < -500) go(1);
              else if (info.offset.x > 70 || info.velocity.x > 500) go(-1);
            }}
            onTap={() => setZoomed((z) => !z)}
          />
        </AnimatePresence>

        {count > 1 && !zoomed && (
          <>
            <Arrow dir="prev" onClick={() => go(-1)} className="absolute left-4 top-1/2 hidden -translate-y-1/2 md:flex" />
            <Arrow dir="next" onClick={() => go(1)} className="absolute right-4 top-1/2 hidden -translate-y-1/2 md:flex" />
          </>
        )}
      </div>

      {/* Thumbnails */}
      {count > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 no-scrollbar">
          {images.map((src, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setZoomed(false);
                setIndex(i);
              }}
              aria-label={`Show photo ${i + 1}`}
              className={`h-14 w-11 flex-shrink-0 overflow-hidden rounded-lg transition ${i === index ? 'ring-2 ring-stone-900 ring-offset-2' : 'opacity-50 hover:opacity-100'}`}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
};

/* ---------- On-page gallery ---------- */
const ProductGallery = ({ images: rawImages, name }) => {
  const images = rawImages?.length ? rawImages : ['/placeholder.png'];
  const count = images.length;
  const [active, setActive] = useState(0);
  const [lightboxAt, setLightboxAt] = useState(null);
  const trackRef = useRef(null);

  // Mobile carousel: work out which slide is showing from the scroll position
  const onTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(i);
  };

  const scrollToSlide = (i) => {
    const el = trackRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  const step = (dir) => setActive((i) => (i + dir + count) % count);

  return (
    <>
      {/* Mobile: full-bleed swipeable carousel */}
      <div className="relative -mx-4 md:hidden">
        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          className="flex snap-x snap-mandatory overflow-x-auto no-scrollbar"
        >
          {images.map((src, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setLightboxAt(i)}
              aria-label={`View photo ${i + 1} full screen`}
              className="aspect-[4/5] w-full flex-shrink-0 snap-center bg-stone-100"
            >
              <img
                src={src}
                alt={i === 0 ? name : `${name} – photo ${i + 1}`}
                loading={i === 0 ? 'eager' : 'lazy'}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>

        {count > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1.5 backdrop-blur-sm">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToSlide(i)}
                  aria-label={`Go to photo ${i + 1}`}
                  className="relative h-1.5 rounded-full bg-stone-300 transition-all duration-300"
                  style={{ width: i === active ? 18 : 6 }}
                >
                  {i === active && <span className="absolute inset-0 rounded-full bg-stone-900" />}
                </button>
              ))}
            </div>
          </div>
        )}

        <span className="pointer-events-none absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] text-stone-700 backdrop-blur-sm">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607ZM10.5 7.5v6m3-3h-6" />
          </svg>
          Tap to zoom
        </span>
      </div>

      {/* Desktop: main photo + thumbnails */}
      <div className="hidden gap-4 md:flex">
        {count > 1 && (
          <div className="flex w-20 flex-shrink-0 flex-col gap-3">
            {images.map((src, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1}`}
                className={`aspect-[4/5] overflow-hidden rounded-xl transition ${
                  i === active ? 'ring-2 ring-stone-900 ring-offset-2' : 'opacity-60 hover:opacity-100'
                }`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="group relative aspect-[4/5] flex-1 overflow-hidden rounded-2xl bg-stone-100">
          <AnimatePresence initial={false}>
            <motion.button
              key={active}
              type="button"
              onClick={() => setLightboxAt(active)}
              aria-label="View full screen"
              className="absolute inset-0 cursor-zoom-in"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease }}
            >
              <img
                src={images[active]}
                alt={active === 0 ? name : `${name} – photo ${active + 1}`}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </motion.button>
          </AnimatePresence>

          {count > 1 && (
            <>
              <Arrow dir="prev" onClick={() => step(-1)} className="absolute left-4 top-1/2 z-10 -translate-y-1/2 opacity-0 group-hover:opacity-100" />
              <Arrow dir="next" onClick={() => step(1)} className="absolute right-4 top-1/2 z-10 -translate-y-1/2 opacity-0 group-hover:opacity-100" />
            </>
          )}
        </div>
      </div>

      {createPortal(
        <AnimatePresence>
          {lightboxAt !== null && (
            <Lightbox images={images} name={name} startIndex={lightboxAt} onClose={() => setLightboxAt(null)} />
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default ProductGallery;
