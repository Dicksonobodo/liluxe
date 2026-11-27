import React from 'react';

const Skeleton = ({ className = '', variant = 'rectangular' }) => {
  const baseStyles = 'animate-pulse bg-stone-200';
  
  const variants = {
    rectangular: '',
    text: 'h-4 rounded',
    circular: 'rounded-full',
  };

  return <div className={`${baseStyles} ${variants[variant]} ${className}`} />;
};

// Product Card Skeleton
export const ProductCardSkeleton = () => (
  <div>
    <Skeleton className="w-full aspect-[4/5] rounded-2xl" />
    <div className="space-y-2 px-0.5 pt-3">
      <Skeleton variant="text" className="h-2.5 w-1/3" />
      <Skeleton variant="text" className="w-4/5" />
      <Skeleton variant="text" className="w-1/3" />
    </div>
  </div>
);

// Product Grid Skeleton
export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-12 lg:grid-cols-4">
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

export default Skeleton;