import { useEffect } from 'react';

const BRAND = 'LILUXE STORE';
const DEFAULT_TITLE = `${BRAND} — Clothes, Bags & Shoes`;

// Sets the browser tab title, e.g. "Bags | LILUXE STORE", and restores the default on leaving the page
export const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | ${BRAND}` : DEFAULT_TITLE;
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title]);
};
