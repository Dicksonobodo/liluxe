import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Button, Input, Badge } from '../components/ui';
import { useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getGuestOrderIds } from '../utils/guestOrders';

const OrderTracking = () => {
  useDocumentTitle('Track Order');
  const { user } = useAuth();
  const [orderIdInput, setOrderIdInput] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const toast = useToast();

  const sortNewestFirst = (list) => [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Show orders straight away: signed-in customers' own orders, plus any placed on this device as a guest
  useEffect(() => {
    let active = true;
    const guestIds = getGuestOrderIds();
    if (!user?.uid && guestIds.length === 0) return;

    const loadMine = user?.uid
      ? getDocs(query(collection(db, 'orders'), where('customerId', '==', user.uid))).then((snapshot) =>
          snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
        )
      : Promise.resolve([]);

    const loadGuest = Promise.all(
      guestIds.map((id) =>
        getDoc(doc(db, 'orders', id))
          .then((snap) => (snap.exists() ? { id: snap.id, ...snap.data() } : null))
          .catch(() => null)
      )
    ).then((list) => list.filter(Boolean));

    Promise.all([loadMine, loadGuest])
      .then(([mine, guest]) => {
        if (!active) return;
        const byId = new Map([...guest, ...mine].map((o) => [o.id, o]));
        setOrders(sortNewestFirst([...byId.values()]));
        setSearched(true);
      })
      .catch((error) => {
        console.error('Error fetching orders:', error);
        if (active) toast.error('Failed to load your orders. Please try again.');
      });

    return () => {
      active = false;
    };
  }, [user?.uid, toast]);

  // Anyone can look up a single order with the order ID from their WhatsApp confirmation
  const handleLookup = async (e) => {
    e.preventDefault();
    const orderId = orderIdInput.trim().replace(/^#/, '');

    if (!orderId) {
      toast.error('Please enter your order ID');
      return;
    }

    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'orders', orderId));
      if (!snap.exists()) {
        toast.info('No order found with that ID. Check it matches your WhatsApp message exactly.');
        return;
      }
      const found = { id: snap.id, ...snap.data() };
      setOrders((prev) => sortNewestFirst([found, ...prev.filter((o) => o.id !== found.id)]));
      setSearched(true);
      setOrderIdInput('');
    } catch (error) {
      console.error('Error fetching order:', error);
      toast.error('Failed to fetch the order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      confirmed: 'confirmed',
      processing: 'processing',
      shipped: 'shipped',
      delivered: 'delivered'
    };
    return colors[status] || 'default';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 md:py-12">
      {/* Header */}
      <div className="text-center mb-8 md:mb-12">
        <h1 className="font-serif text-3xl md:text-5xl font-semibold mb-4">
          Track Your Order
        </h1>
        <p className="text-stone-600 mb-6">
          {user
            ? 'Your orders appear below.'
            : 'Orders placed on this device appear below. Ordered elsewhere? Enter the order ID from your WhatsApp confirmation.'}
        </p>

        {!user && (
          <div className="bg-stone-100 rounded-2xl p-4 max-w-2xl mx-auto text-left">
            <p className="text-sm text-stone-700">
              <Link to="/auth" className="underline font-medium hover:text-stone-900">Sign in</Link> to see all your
              orders in one place without needing an order ID.
            </p>
          </div>
        )}
      </div>

      {/* Order ID lookup */}
      <form onSubmit={handleLookup} className="max-w-md mx-auto mb-12">
        {user && <p className="mb-2 text-sm text-stone-600">Ordered before signing in? Look it up by order ID:</p>}
        <div className="flex gap-3">
          <div className="flex-1">
            <Input
              type="text"
              placeholder="Order ID, e.g. aB3dE5fG7hJ9kL1mN2pQ"
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>
          <Button type="submit" variant="primary" loading={loading}>
            Find
          </Button>
        </div>
      </form>

      {user && !searched && (
        <p className="text-center text-sm text-stone-500">Loading your orders…</p>
      )}

      {/* Results */}
      {searched && (
        <div>
          {orders.length === 0 ? (
            <div className="text-center py-16">
              <svg
                className="w-16 h-16 mx-auto text-stone-300 mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <h3 className="font-serif text-2xl mb-2">No orders found</h3>
              <p className="text-stone-600 mb-6">
                Orders you place will show up here.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <h2 className="text-xl font-serif font-semibold">
                Your Orders ({orders.length})
              </h2>

              {orders.map((order) => (
                <div
                  key={order.id}
                  className="border border-stone-200 p-6 hover:border-stone-300 transition-colors"
                >
                  {/* Order Header */}
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 pb-4 border-b border-stone-200">
                    <div>
                      <p className="text-xs text-stone-500 mb-1">Order ID</p>
                      <p className="font-mono text-sm font-medium">
                        {order.id.substring(0, 8).toUpperCase()}
                      </p>
                    </div>
                    <div className="mt-2 md:mt-0">
                      <Badge variant={getStatusColor(order.status)}>
                        {order.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Order Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-stone-500 mb-1">Order Date</p>
                      <p className="text-sm">
                        {new Date(order.createdAt).toLocaleDateString('en-NG', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500 mb-1">Total Amount</p>
                      <p className="text-sm font-semibold">
                        ₦{order.totalPrice.toLocaleString('en-NG')}
                      </p>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div>
                    <p className="text-xs text-stone-500 mb-2">Items</p>
                    <div className="space-y-3">
                      {order.items.map((item, index) => (
                        <div
                          key={index}
                          className="flex gap-3 text-sm bg-stone-50 p-3 rounded"
                        >
                          {/* Product Image */}
                          {item.image && (
                            <div className="w-16 h-16 flex-shrink-0 bg-stone-100">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          {/* Product Details */}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-stone-900 mb-1">{item.name}</p>
                            <div className="text-xs text-stone-600 space-y-0.5">
                              <p>Size: {item.size}</p>
                              {item.color && <p>Color: {item.color}</p>}
                              <p>Qty: {item.quantity}</p>
                            </div>
                          </div>

                          {/* Price */}
                          <div className="text-right flex-shrink-0">
                            <p className="font-medium">
                              ₦{(item.price * item.quantity).toLocaleString('en-NG')}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Status Timeline (if delivered or shipped) */}
                  {(order.status === 'shipped' || order.status === 'delivered') && (
                    <div className="mt-6 pt-6 border-t border-stone-200">
                      <div className="flex items-center gap-2 text-sm text-stone-600">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {order.status === 'shipped' 
                          ? 'Your order is on its way!'
                          : 'Your order has been delivered'
                        }
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Help Section */}
      <div className="mt-12 pt-8 border-t border-stone-200 text-center">
        <p className="text-sm text-stone-600 mb-2">
          Need help with your order?
        </p>
        <a
          href="https://wa.me/2348052465801"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-stone-900 hover:underline"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
          </svg>
          Contact us on WhatsApp
        </a>
      </div>
    </div>
  );
};

export default OrderTracking;