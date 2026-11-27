import { collection, doc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';

const summarise = (ratings) => {
  const reviewCount = ratings.length;
  const ratingTotal = ratings.reduce((sum, r) => sum + (Number(r) || 0), 0);
  const averageRating = reviewCount ? Math.round((ratingTotal / reviewCount) * 10) / 10 : 0;
  return { reviewCount, ratingTotal, averageRating };
};

/** Admin only: recompute one product's rating summary from its reviews. */
export const recalcProductRating = async (productId) => {
  const snap = await getDocs(query(collection(db, 'reviews'), where('productId', '==', productId)));
  const batch = writeBatch(db);
  batch.update(doc(db, 'products', productId), summarise(snap.docs.map((d) => d.data().rating)));
  await batch.commit();
};

/** Admin only: recompute every product's rating summary from all reviews. Returns products updated. */
export const recalcAllRatings = async () => {
  const [productsSnap, reviewsSnap] = await Promise.all([
    getDocs(collection(db, 'products')),
    getDocs(collection(db, 'reviews')),
  ]);

  const ratingsByProduct = {};
  reviewsSnap.docs.forEach((d) => {
    const { productId, rating } = d.data();
    (ratingsByProduct[productId] ||= []).push(rating);
  });

  // Firestore batches hold up to 500 writes
  const docs = productsSnap.docs;
  for (let i = 0; i < docs.length; i += 450) {
    const batch = writeBatch(db);
    docs.slice(i, i + 450).forEach((p) => batch.update(p.ref, summarise(ratingsByProduct[p.id] || [])));
    await batch.commit();
  }
  return docs.length;
};
