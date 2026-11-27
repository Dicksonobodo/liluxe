import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

// Orders placed while signed out are remembered on this device, so the shopper can find them
// on Track Order and they're attached to their account the next time they sign in.
const KEY = 'liluxe_guest_orders';

export const getGuestOrderIds = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

const saveGuestOrderIds = (ids) => {
  try {
    if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable (private mode etc.) - nothing to do
  }
};

export const rememberGuestOrder = (orderId) => {
  const ids = getGuestOrderIds();
  if (!ids.includes(orderId)) saveGuestOrderIds([orderId, ...ids].slice(0, 20));
};

/**
 * Attach remembered guest orders to the signed-in customer.
 * Orders that can't be claimed (already someone's, deleted) are forgotten; network failures are retried next time.
 */
export const claimGuestOrders = async (uid) => {
  const ids = getGuestOrderIds();
  if (!uid || ids.length === 0) return;

  const keep = [];
  await Promise.all(
    ids.map(async (orderId) => {
      try {
        await updateDoc(doc(db, 'orders', orderId), { customerId: uid });
      } catch (error) {
        if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded') keep.push(orderId);
      }
    })
  );
  saveGuestOrderIds(keep);
};
