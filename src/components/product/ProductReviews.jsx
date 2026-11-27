import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { ease } from '../ui/motion';
import ReviewForm from './ReviewForm';

const INITIAL_VISIBLE = 3;

const Stars = ({ value, className = 'h-3.5 w-3.5' }) => (
  <span className="flex items-center" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <svg key={i} className={`${className} ${i <= Math.round(value) ? 'text-amber-500' : 'text-stone-200'}`} fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ))}
  </span>
);

const ReviewItem = ({ review }) => {
  const [expanded, setExpanded] = useState(false);
  const long = (review.comment || '').length > 220;
  const name = review.userName?.includes('@') ? review.userName.split('@')[0] : review.userName || 'Customer';

  return (
    <li className="py-5 first:pt-0">
      <div className="mb-2 flex items-center gap-3">
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold uppercase text-stone-600">
          {name.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{name}</p>
          <div className="flex items-center gap-2">
            <Stars value={review.rating} className="h-3 w-3" />
            <span className="text-[11px] text-stone-400">
              {new Date(review.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>
      <p className={`text-sm leading-relaxed text-stone-600 ${long && !expanded ? 'line-clamp-3' : ''}`}>{review.comment}</p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-xs font-medium text-stone-900 underline underline-offset-4"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </li>
  );
};

const ProductReviews = ({ productId }) => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const snap = await getDocs(query(collection(db, 'reviews'), where('productId', '==', productId)));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return list;
    } catch (error) {
      console.error('Error fetching reviews:', error);
      return null;
    }
  }, [productId]);

  useEffect(() => {
    let active = true;
    load().then((list) => {
      if (!active) return;
      if (list) setReviews(list);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [load]);

  const handleSubmitted = async () => {
    setFormOpen(false);
    const list = await load();
    if (list) setReviews(list);
  };

  const count = reviews.length;
  const average = count ? reviews.reduce((s, r) => s + (r.rating || 0), 0) / count : 0;
  const alreadyReviewed = user && reviews.some((r) => r.userId === user.uid);
  const visible = showAll ? reviews : reviews.slice(0, INITIAL_VISIBLE);

  return (
    <div className="mx-auto max-w-3xl">
      {/* Summary + action */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h2 className="mb-2 font-serif text-2xl font-semibold">Reviews</h2>
          {loading ? (
            <span className="block h-4 w-32 animate-pulse rounded bg-stone-200" />
          ) : count > 0 ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold tabular-nums">{average.toFixed(1)}</span>
              <Stars value={average} />
              <span className="text-stone-500">
                · {count} review{count !== 1 ? 's' : ''}
              </span>
            </div>
          ) : (
            <p className="text-sm text-stone-500">No reviews yet</p>
          )}
        </div>

        {!user ? (
          <Link
            to="/auth"
            className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium transition-colors hover:border-stone-900"
          >
            Sign in to review
          </Link>
        ) : alreadyReviewed ? (
          <span className="flex items-center gap-1.5 text-xs text-stone-500">
            <svg className="h-4 w-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
            You've reviewed this
          </span>
        ) : (
          !formOpen && (
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2 text-sm font-medium transition-colors hover:border-stone-900"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" />
              </svg>
              Write a review
            </button>
          )
        )}
      </div>

      {/* Inline form, only when asked for */}
      <AnimatePresence initial={false}>
        {formOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease }}
            className="overflow-hidden"
          >
            <div className="border-b border-stone-200 py-5">
              <ReviewForm productId={productId} onReviewSubmitted={handleSubmitted} onCancel={() => setFormOpen(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List */}
      {!loading && count === 0 && !formOpen && (
        <p className="py-6 text-sm text-stone-500">Be the first to share what you think.</p>
      )}

      {count > 0 && (
        <>
          <ul className="divide-y divide-stone-100 pt-5">
            {visible.map((review) => (
              <ReviewItem key={review.id} review={review} />
            ))}
          </ul>
          {count > INITIAL_VISIBLE && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-2 w-full rounded-full border border-stone-200 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-900"
            >
              {showAll ? 'Show fewer' : `Show all ${count} reviews`}
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default ProductReviews;
