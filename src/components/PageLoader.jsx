import React from 'react';
import { motion } from 'framer-motion';
import { ease } from './ui/motion';

const WORD = 'LILUXE';
const curtain = [0.76, 0, 0.24, 1];

const PageLoader = () => {
  return (
    <motion.div
      role="status"
      aria-label="Loading LILUXE"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-white"
      exit={{ y: '-100%', transition: { duration: 0.8, ease: curtain, delay: 0.15 } }}
    >
      <motion.div
        className="flex flex-col items-center"
        exit={{ opacity: 0, y: -24, transition: { duration: 0.35, ease } }}
      >
        {/* Wordmark - letters rise into view */}
        <h1 className="flex font-serif text-5xl md:text-6xl font-semibold text-stone-900" aria-hidden="true">
          {WORD.split('').map((letter, i) => (
            <span key={i} className="overflow-hidden px-[0.06em]">
              <motion.span
                className="inline-block"
                initial={{ y: '110%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, ease, delay: 0.1 + i * 0.06 }}
              >
                {letter}
              </motion.span>
            </span>
          ))}
        </h1>

        {/* Progress line */}
        <div className="relative mt-6 h-px w-32 overflow-hidden bg-stone-200">
          <motion.span
            className="absolute inset-0 origin-left bg-stone-900"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.1, ease: [0.65, 0, 0.35, 1], delay: 0.35 }}
          />
        </div>

        {/* Tagline */}
        <motion.p
          className="mt-5 text-[10px] font-medium uppercase tracking-[0.4em] text-stone-500"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.6 }}
        >
          Clothes · Bags · Shoes
        </motion.p>
      </motion.div>
    </motion.div>
  );
};

export default PageLoader;
