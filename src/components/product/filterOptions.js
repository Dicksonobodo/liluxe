// Options shown in the Shop filter sheet and as active-filter tags
export const PRICE_RANGES = [
  { value: '', label: 'Any price' },
  { value: '0-10000', label: 'Under ₦10k' },
  { value: '10000-25000', label: '₦10k – ₦25k' },
  { value: '25000-50000', label: '₦25k – ₦50k' },
  { value: '50000+', label: '₦50k+' },
];

export const SIZES = [
  { value: '', label: 'All' },
  { value: 'S', label: 'S' },
  { value: 'M', label: 'M' },
  { value: 'L', label: 'L' },
  { value: 'XL', label: 'XL' },
];

export const RATINGS = [
  { value: '', label: 'Any rating' },
  { value: '4', label: '4★ & up' },
  { value: '3', label: '3★ & up' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'popular', label: 'Most Popular' },
];
