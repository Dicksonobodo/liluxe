import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ease } from '../ui/motion';

/**
 * Mobile-only floating bar that sits just above the bottom nav.
 * Pass `show` (usually "the page's main button is off screen") to slide it in and out.
 */
const StickyActionBar = ({ show, children }) =>
  createPortal(
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-x-0 z-30 mx-auto w-[calc(100%-2rem)] max-w-sm md:hidden bottom-[calc(5rem+env(safe-area-inset-bottom))]"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: { duration: 0.35, ease } }}
          exit={{ y: 24, opacity: 0, transition: { duration: 0.2, ease } }}
        >
          <div className="flex items-center gap-3 rounded-full border border-stone-200/70 bg-white/90 p-1.5 pl-5 shadow-[0_10px_40px_-10px_rgba(28,25,23,0.3)] backdrop-blur-xl">
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );

export default StickyActionBar;
