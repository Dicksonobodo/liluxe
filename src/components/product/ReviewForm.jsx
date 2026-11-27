import React, { useState } from 'react';
import { collection, doc, query, where, getDocs, runTransaction } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../ui';

class AlreadyReviewedError extends Error {}

const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Love it'];

const ReviewForm = ({ productId, onReviewSubmitted, onCancel }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user) {
      toast.error('Please sign in to leave a review');
      return;
    }

    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    if (!comment.trim()) {
      toast.error('Please write a review');
      return;
    }

    setSubmitting(true);

    try {
      // Check if user already reviewed this product
      const existingReviewQuery = query(
        collection(db, 'reviews'),
        where('productId', '==', productId),
        where('userId', '==', user.uid)
      );
      const existingReviews = await getDocs(existingReviewQuery);

      if (!existingReviews.empty) {
        toast.error('You have already reviewed this product');
        setSubmitting(false);
        return;
      }

      // Save the review and add it to the product's rating totals in one transaction.
      // The review ID "<productId>_<userId>" means one review per person per product.
      const reviewRef = doc(db, 'reviews', `${productId}_${user.uid}`);
      const productRef = doc(db, 'products', productId);

      await runTransaction(db, async (transaction) => {
        const [existing, productSnap] = await Promise.all([transaction.get(reviewRef), transaction.get(productRef)]);
        if (existing.exists()) throw new AlreadyReviewedError();
        if (!productSnap.exists()) throw new Error('Product not found');

        const product = productSnap.data();
        const oldCount = product.reviewCount || 0;
        // Same formula as firestore.rules uses for products created before ratingTotal existed
        const oldTotal = product.ratingTotal ?? (product.averageRating || 0) * oldCount;
        const reviewCount = oldCount + 1;
        const ratingTotal = oldTotal + rating;

        transaction.set(reviewRef, {
          productId,
          userId: user.uid,
          userName: user.name || user.email,
          rating,
          comment: comment.trim(),
          createdAt: new Date().toISOString()
        });
        transaction.update(productRef, {
          reviewCount,
          ratingTotal,
          averageRating: Math.round((ratingTotal / reviewCount) * 10) / 10,
          lastReviewId: reviewRef.id
        });
      });

      toast.success('Review submitted successfully!');
      setRating(0);
      setComment('');

      if (onReviewSubmitted) {
        onReviewSubmitted();
      }
    } catch (error) {
      if (error instanceof AlreadyReviewedError) {
        toast.error('You have already reviewed this product');
      } else {
        console.error('Error submitting review:', error);
        toast.error('Failed to submit review');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const shownRating = hoveredRating || rating;

  if (!user) return null; // the reviews section shows a "Sign in to review" link instead

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Star rating */}
      <div className="flex items-center gap-3">
        <div className="flex items-center" onMouseLeave={() => setHoveredRating(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoveredRating(star)}
              aria-label={`Rate ${star} star${star !== 1 ? 's' : ''}`}
              aria-pressed={rating === star}
              className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/30"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              <svg
                className={`pointer-events-none h-7 w-7 transition-colors ${star <= shownRating ? 'text-amber-500' : 'text-stone-200'}`}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </button>
          ))}
        </div>
        <span className="text-sm text-stone-500">{shownRating ? RATING_WORDS[shownRating] : 'Tap to rate'}</span>
      </div>

      {/* Comment */}
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        maxLength={2000}
        aria-label="Your review"
        className="w-full resize-none rounded-xl border border-stone-200 px-4 py-3 text-sm transition-colors placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
        placeholder="How was the fit, quality, delivery?"
      />

      {/* Actions */}
      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-4 py-2 text-sm text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-stone-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
        >
          {submitting ? 'Posting…' : 'Post review'}
        </button>
      </div>
    </form>
  );
};

export default ReviewForm;
