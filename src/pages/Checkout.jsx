import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, runTransaction } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/ui';
import { Button, Input } from '../components/ui';
import PhoneInput from '../components/PhoneInput';
import CartItem from '../components/cart/CartItem';
import { formatNigerianPhone, isValidNigerianPhone } from '../utils/whatsapp';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { rememberGuestOrder } from '../utils/guestOrders';
import { formatNaira } from '../utils/format';

// Matches the limit in firestore.rules (each product + size + colour is one line)
const MAX_LINES_PER_ORDER = 10;

// Thrown inside the checkout transaction when the cart is out of date
class CheckoutProblem extends Error {
  constructor(problems, products) {
    super(problems.join('; '));
    this.problems = problems;
    this.products = products;
  }
}

const Checkout = () => {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const { cart, cartTotal, clearCart, refreshCartItems } = useCart();
  const { user } = useAuth();
  const toast = useToast();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Redirect if cart is empty
  if (cart.length === 0) {
    return (
      <div className="max-w-screen-xl mx-auto px-4 md:px-6 py-16 text-center">
        <h2 className="font-serif text-3xl mb-4">Your cart is empty</h2>
        <p className="text-stone-600 mb-8">Add some items before checking out</p>
        <Button onClick={() => navigate('/shop')}>Continue Shopping</Button>
      </div>
    );
  }

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!isValidNigerianPhone(formData.phone)) {
      newErrors.phone = 'Please enter a valid Nigerian phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    if (cart.length > MAX_LINES_PER_ORDER) {
      toast.error(`Orders can include up to ${MAX_LINES_PER_ORDER} different items. Please split your order.`);
      return;
    }
    const productIds = [...new Set(cart.map((item) => item.id))];

    setLoading(true);

    try {
      // Format phone number
      const formattedPhone = formatNigerianPhone(formData.phone);
      const orderRef = doc(collection(db, 'orders'));
      const now = new Date().toISOString();

      // One transaction: re-check live prices and stock, create the order and lower stock together.
      // The security rules only allow stock to drop as part of a genuine new order like this.
      const order = await runTransaction(db, async (transaction) => {
        const snaps = await Promise.all(productIds.map((id) => transaction.get(doc(db, 'products', id))));
        const products = Object.fromEntries(snaps.map((snap) => [snap.id, snap.exists() ? snap.data() : null]));

        // Total quantity wanted per product + size (the same size can be in the cart in two colours)
        const wanted = {};
        cart.forEach((item) => {
          const key = `${item.id}|${item.selectedSize}`;
          wanted[key] = (wanted[key] || 0) + item.quantity;
        });

        const problems = [];
        cart.forEach((item) => {
          const product = products[item.id];
          if (!product) {
            problems.push(`${item.name} is no longer available`);
            return;
          }
          const stock = product.sizes?.find((s) => s.size === item.selectedSize)?.stock ?? 0;
          const key = `${item.id}|${item.selectedSize}`;
          if (wanted[key] > stock) {
            problems.push(
              stock === 0
                ? `${item.name} (size ${item.selectedSize}) just sold out`
                : `Only ${stock} of ${item.name} (size ${item.selectedSize}) left`
            );
            wanted[key] = 0; // report once per product + size
          }
          if (product.price !== item.price) {
            problems.push(`${item.name} is now ${formatNaira(product.price)}`);
          }
        });

        if (problems.length > 0) {
          throw new CheckoutProblem(problems, products);
        }

        const items = cart.map((item) => ({
          productId: item.id,
          name: item.name,
          size: item.selectedSize,
          color: item.selectedColor || '',
          quantity: item.quantity,
          price: products[item.id].price,
          image: item.image || ''
        }));
        const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

        transaction.set(orderRef, {
          customerId: user?.uid || null,
          customerName: formData.name.trim(),
          customerPhone: formattedPhone,
          items,
          totalPrice,
          status: 'confirmed',
          createdAt: now,
          updatedAt: now
        });

        productIds.forEach((id) => {
          const sizes = products[id].sizes.map((s) => {
            const qty = cart
              .filter((item) => item.id === id && item.selectedSize === s.size)
              .reduce((sum, item) => sum + item.quantity, 0);
            return qty ? { ...s, stock: s.stock - qty } : s;
          });
          transaction.update(doc(db, 'products', id), { sizes, lastOrderId: orderRef.id });
        });

        return { items, totalPrice };
      });

      if (!user) rememberGuestOrder(orderRef.id);

      // Build WhatsApp URL
      const whatsappData = {
        orderId: orderRef.id,
        customerName: formData.name.trim(),
        customerPhone: formattedPhone,
        items: order.items,
        totalPrice: order.totalPrice
      };

      const storeWhatsApp = '2348052465801';
      const itemsList = whatsappData.items
        .map((item, index) => {
          const colorText = item.color ? `\n   Color: ${item.color}` : '';
          return `${index + 1}. ${item.name}\n   Size: ${item.size}${colorText}\n   Quantity: ${item.quantity}\n   Price: ₦${(item.price * item.quantity).toLocaleString('en-NG')}`;
        })
        .join('\n\n');

      const message = `*NEW ORDER - LILUXE STORE*

*Order ID:* ${whatsappData.orderId}

*Customer Details:*
Name: ${whatsappData.customerName}
Phone: ${whatsappData.customerPhone}

*Items Ordered:*
${itemsList}

*Total Amount:* ₦${whatsappData.totalPrice.toLocaleString('en-NG')}

---
Order placed on ${new Date().toLocaleString('en-NG', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })}`;

      const encodedMessage = encodeURIComponent(message);
      const whatsappURL = `https://wa.me/${storeWhatsApp}?text=${encodedMessage}`;

      // Clear cart first
      clearCart();

      // Redirect to success page with WhatsApp link
      navigate(`/order-success/${orderRef.id}`, { 
        state: { whatsappURL } 
      });

      // Show success message
      toast.success('Order placed successfully!');
    } catch (error) {
      if (error instanceof CheckoutProblem) {
        // Update the cart with the latest prices/stock so the shopper can review and try again
        refreshCartItems(error.products);
        error.problems.forEach((problem) => toast.error(problem));
        toast.info('Your cart has been updated. Please review it and place your order again.');
      } else {
        console.error('Error placing order:', error);
        toast.error('Failed to place order. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-screen-xl mx-auto px-4 md:px-6 py-8 md:py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-serif text-3xl md:text-4xl font-semibold mb-2">
          Checkout
        </h1>
        <p className="text-stone-600">Complete your order</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
        {/* Checkout Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer Information */}
            <div className="border border-stone-200 p-6">
              <h2 className="text-xl font-serif font-semibold mb-6">
                Customer Information
              </h2>

              <div className="space-y-4">
                <Input
                  label="Full Name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  error={errors.name}
                  required
                />

                <PhoneInput
                  value={formData.phone}
                  onChange={(phone) => setFormData({ ...formData, phone })}
                  error={errors.phone}
                />
              </div>
            </div>

            {/* Order Review */}
            <div className="border border-stone-200 p-6">
              <h2 className="text-xl font-serif font-semibold mb-6">
                Order Review
              </h2>

              <div className="space-y-4">
                {cart.map((item) => (
                  <CartItem
                    key={`${item.id}-${item.selectedSize}-${item.selectedColor || ''}`}
                    item={item}
                    compact
                  />
                ))}
              </div>
            </div>

            {/* Important Notes */}
            <div className="bg-stone-50 border border-stone-200 p-6">
              <h3 className="font-semibold mb-3">Important Information</h3>
              <ul className="space-y-2 text-sm text-stone-600">
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-stone-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  After placing your order, our team will contact you via WhatsApp to confirm details and arrange delivery.
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-stone-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Payments will be made immediately we contact you so we can start processing your order.
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-stone-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Make sure your phone number is correct to receive order updates.
                </li>
              </ul>
            </div>

            {/* Mobile Submit Button */}
            <div className="lg:hidden">
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                loading={loading}
              >
                Place Order
              </Button>
            </div>
          </form>
        </div>

        {/* Order Summary - Sticky on Desktop */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="border border-stone-200 p-6 space-y-4">
            <h3 className="text-xl font-serif font-semibold">
              Order Summary
            </h3>

            <div className="space-y-3 py-4 border-y border-stone-200">
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Items ({cart.length})</span>
                <span>₦{cartTotal.toLocaleString('en-NG')}</span>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Shipping</span>
                <span className="text-stone-500">To be confirmed</span>
              </div>
            </div>

            <div className="flex justify-between text-lg pt-2">
              <span className="font-semibold">Total</span>
              <span className="font-semibold">
                ₦{cartTotal.toLocaleString('en-NG')}
              </span>
            </div>

            {/* Desktop Submit Button */}
            <div className="hidden lg:block">
              <Button
                onClick={handleSubmit}
                variant="primary"
                className="w-full"
                loading={loading}
              >
                Place Order
              </Button>
            </div>

            <div className="pt-4 space-y-2 text-xs text-stone-600">
              <p className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Secure checkout
              </p>
              <p className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                We'll contact you via WhatsApp
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;