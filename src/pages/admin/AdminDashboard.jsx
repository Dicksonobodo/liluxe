import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import Skeleton from '../../components/ui/Skeleton';
import { ease, fadeUp, stagger } from '../../components/ui/motion';
import { formatNaira } from '../../utils/format';

const DAY = 24 * 60 * 60 * 1000;
const LOW_STOCK = 3;

const PERIODS = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 0, label: 'All time' },
];

const STATUSES = [
  { value: 'confirmed', label: 'New', hint: 'Waiting to be processed' },
  { value: 'processing', label: 'Processing', hint: 'Being packed' },
  { value: 'shipped', label: 'Shipped', hint: 'On the way' },
  { value: 'delivered', label: 'Delivered', hint: 'Completed' },
];

const STATUS_DOT = {
  confirmed: 'bg-amber-500',
  processing: 'bg-sky-500',
  shipped: 'bg-violet-500',
  delivered: 'bg-emerald-500',
};

// ---------- helpers ----------
const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const compactNaira = (n) => {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `₦${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `₦${Math.round(n)}`;
};

const timeAgo = (date) => {
  const mins = Math.round((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
};

const pctChange = (current, previous) => {
  if (!previous) return current ? null : 0; // no baseline to compare with
  return ((current - previous) / previous) * 100;
};

const summarise = (orders) => {
  const revenue = orders.reduce((s, o) => s + (o.totalPrice || 0), 0);
  const items = orders.reduce((s, o) => s + (o.items || []).reduce((t, i) => t + (i.quantity || 0), 0), 0);
  return { revenue, orders: orders.length, items, aov: orders.length ? revenue / orders.length : 0 };
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

// ---------- small pieces ----------
const Card = ({ className = '', children }) => (
  <motion.section variants={fadeUp} className={`rounded-2xl border border-stone-200 bg-white ${className}`}>
    {children}
  </motion.section>
);

const CardHeader = ({ title, action }) => (
  <div className="flex items-center justify-between gap-4 border-b border-stone-100 px-5 py-4 md:px-6">
    <h2 className="font-serif text-lg font-semibold">{title}</h2>
    {action}
  </div>
);

const Delta = ({ value }) => {
  if (value === null) return <span className="text-xs text-stone-400">New activity</span>;
  if (value === undefined) return null;
  const up = value >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${up ? 'text-emerald-700' : 'text-red-600'}`}>
      <svg className={`h-3 w-3 ${up ? '' : 'rotate-180'}`} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
        <path d="M6 2.5 10 8H2z" />
      </svg>
      {Math.abs(value).toFixed(0)}%
      <span className="ml-1 font-normal text-stone-400">vs previous</span>
    </span>
  );
};

const Kpi = ({ label, value, delta, icon }) => (
  <Card className="p-5 md:p-6">
    <div className="mb-4 flex items-center justify-between">
      <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-stone-500">{label}</span>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-stone-600">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
          <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
        </svg>
      </span>
    </div>
    <p className="mb-1.5 break-words font-serif text-xl font-semibold tabular-nums sm:text-2xl md:text-3xl">{value}</p>
    <Delta value={delta} />
  </Card>
);

// ---------- revenue chart (single series: bars, hover tooltip, recessive grid) ----------
const RevenueChart = ({ buckets }) => {
  const [hover, setHover] = useState(null);
  const max = Math.max(...buckets.map((b) => b.revenue), 0);
  // Round the top of the scale to a tidy number
  const step = max > 0 ? Math.pow(10, Math.floor(Math.log10(max))) / 2 : 1;
  const top = max > 0 ? Math.ceil(max / step) * step : 1;
  const ticks = [top, top / 2, 0];
  const labelEvery = Math.ceil(buckets.length / 6);

  if (max === 0) {
    return <p className="flex h-56 items-center justify-center text-sm text-stone-500">No sales in this period yet.</p>;
  }

  return (
    <div>
      <div className="relative flex h-56 gap-3">
        {/* Y axis */}
        <div className="flex w-10 flex-col justify-between pb-6 text-right text-[10px] tabular-nums text-stone-400">
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {compactNaira(t)}
            </span>
          ))}
        </div>

        <div className="relative flex-1">
          {/* Grid */}
          <div className="pointer-events-none absolute inset-x-0 bottom-6 top-0 flex flex-col justify-between">
            {ticks.map((t) => (
              <span key={t} className={`h-px w-full ${t === 0 ? 'bg-stone-300' : 'bg-stone-100'}`} />
            ))}
          </div>

          {/* Bars */}
          <div className={`absolute inset-x-0 bottom-6 top-0 flex items-end ${buckets.length > 45 ? 'gap-px' : 'gap-[2px]'}`} onMouseLeave={() => setHover(null)}>
            {buckets.map((b, i) => (
              <button
                key={b.key}
                type="button"
                className="group relative flex h-full flex-1 items-end justify-center outline-none"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => setHover(i)}
                aria-label={`${b.label}: ${formatNaira(b.revenue)} from ${b.orders} order${b.orders !== 1 ? 's' : ''}`}
              >
                <motion.span
                  className={`block w-full max-w-[28px] rounded-t-[4px] transition-colors ${
                    hover === null || hover === i ? 'bg-stone-900' : 'bg-stone-300'
                  }`}
                  initial={{ height: 0 }}
                  animate={{ height: `${(b.revenue / top) * 100}%` }}
                  transition={{ duration: 0.6, ease, delay: Math.min(i * 0.01, 0.3) }}
                />
              </button>
            ))}
          </div>

          {/* X labels */}
          <div className={`absolute inset-x-0 bottom-0 flex h-5 text-[10px] text-stone-400 ${buckets.length > 45 ? 'gap-px' : 'gap-[2px]'}`}>
            {buckets.map((b, i) => (
              <span key={b.key} className="flex-1 overflow-visible whitespace-nowrap text-center">
                {i % labelEvery === 0 || i === buckets.length - 1 ? b.short : ''}
              </span>
            ))}
          </div>

          {/* Tooltip */}
          {hover !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-stone-900 px-3 py-2 text-xs text-white shadow-lg"
              style={{ left: `clamp(60px, ${((hover + 0.5) / buckets.length) * 100}%, calc(100% - 60px))` }}
            >
              <p className="mb-0.5 text-stone-300">{buckets[hover].label}</p>
              <p className="font-semibold tabular-nums">{formatNaira(buckets[hover].revenue)}</p>
              <p className="text-stone-300">
                {buckets[hover].orders} order{buckets[hover].orders !== 1 ? 's' : ''}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const DashboardSkeleton = () => (
  <div className="space-y-6">
    <Skeleton variant="text" className="h-9 w-64" />
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-32 rounded-2xl" />
      ))}
    </div>
    <div className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  </div>
);

// ---------- page ----------
const AdminDashboard = () => {
  useDocumentTitle('Admin Dashboard');
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState(30);

  useEffect(() => {
    let active = true;
    Promise.all([getDocs(collection(db, 'orders')), getDocs(collection(db, 'products'))])
      .then(([ordersSnap, productsSnap]) => {
        if (!active) return;
        setOrders(
          ordersSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .map((o) => ({ ...o, date: new Date(o.createdAt) }))
            .filter((o) => !Number.isNaN(o.date.getTime()))
            .sort((a, b) => b.date - a.date)
        );
        setProducts(productsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      })
      .catch((err) => {
        console.error('Error fetching dashboard data:', err);
        if (active) setError('Could not load dashboard data. Check your connection and refresh.');
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const data = useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const periodStart = period ? new Date(todayStart.getTime() - (period - 1) * DAY) : null;
    const prevStart = period ? new Date(periodStart.getTime() - period * DAY) : null;

    const inPeriod = periodStart ? orders.filter((o) => o.date >= periodStart) : orders;
    const inPrev = period ? orders.filter((o) => o.date >= prevStart && o.date < periodStart) : [];
    const current = summarise(inPeriod);
    const previous = summarise(inPrev);
    const deltas = period
      ? {
          revenue: pctChange(current.revenue, previous.revenue),
          orders: pctChange(current.orders, previous.orders),
          aov: pctChange(current.aov, previous.aov),
          items: pctChange(current.items, previous.items),
        }
      : {};

    // Chart buckets: daily for 7/30/90 days, monthly (last 12 months) for all time
    let buckets;
    if (period) {
      buckets = Array.from({ length: period }, (_, i) => {
        const d = new Date(periodStart.getTime() + i * DAY);
        return {
          key: d.toISOString(),
          start: d,
          end: new Date(d.getTime() + DAY),
          short: d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }),
          label: d.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' }),
        };
      });
    } else {
      buckets = Array.from({ length: 12 }, (_, i) => {
        const start = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
        const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
        return {
          key: start.toISOString(),
          start,
          end,
          short: start.toLocaleDateString('en-NG', { month: 'short' }),
          label: start.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }),
        };
      });
    }
    buckets = buckets.map((b) => {
      const list = orders.filter((o) => o.date >= b.start && o.date < b.end);
      return { ...b, orders: list.length, revenue: list.reduce((s, o) => s + (o.totalPrice || 0), 0) };
    });

    // Status pipeline (all orders, since open orders matter regardless of period)
    const statusCounts = Object.fromEntries(STATUSES.map((s) => [s.value, 0]));
    orders.forEach((o) => {
      if (o.status in statusCounts) statusCounts[o.status] += 1;
    });

    // Best sellers in period
    const sales = {};
    inPeriod.forEach((o) =>
      (o.items || []).forEach((item) => {
        const s = (sales[item.productId] ||= { id: item.productId, name: item.name, image: item.image, units: 0, revenue: 0 });
        s.units += item.quantity || 0;
        s.revenue += (item.price || 0) * (item.quantity || 0);
      })
    );
    const bestSellers = Object.values(sales).sort((a, b) => b.units - a.units).slice(0, 5);

    // Stock alerts
    const stockAlerts = products
      .map((p) => {
        const sizes = p.sizes || [];
        const total = sizes.reduce((s, x) => s + (x.stock || 0), 0);
        const low = sizes.filter((x) => (x.stock || 0) <= LOW_STOCK);
        return { ...p, total, low };
      })
      .filter((p) => p.low.length > 0)
      .sort((a, b) => a.total - b.total);

    const todayOrders = orders.filter((o) => o.date >= todayStart);

    return { current, deltas, buckets, statusCounts, bestSellers, stockAlerts, todayOrders };
  }, [orders, products, period]);

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error}</div>
    );
  }

  const { current, deltas, buckets, statusCounts, bestSellers, stockAlerts, todayOrders } = data;
  const soldOut = stockAlerts.filter((p) => p.total === 0).length;
  const maxStatus = Math.max(...Object.values(statusCounts), 1);
  const firstName = user?.name?.split(' ')[0];

  return (
    <motion.div initial="hidden" animate="visible" variants={stagger(0.05)} className="space-y-6">
      {/* Header */}
      <motion.div variants={fadeUp} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-1 text-sm text-stone-500">
            {new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="font-serif text-3xl font-semibold md:text-4xl">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            {todayOrders.length > 0
              ? `${todayOrders.length} order${todayOrders.length !== 1 ? 's' : ''} today · ${formatNaira(
                  todayOrders.reduce((s, o) => s + (o.totalPrice || 0), 0)
                )}`
              : 'No orders yet today.'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/orders"
            className="rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium transition-colors hover:border-stone-900"
          >
            View orders
          </Link>
          <Link
            to="/admin/products/new"
            className="flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-800"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
            Add product
          </Link>
        </div>
      </motion.div>

      {/* Needs attention */}
      {(statusCounts.confirmed > 0 || stockAlerts.length > 0) && (
        <motion.div variants={fadeUp} className="flex flex-wrap gap-2">
          {statusCounts.confirmed > 0 && (
            <Link
              to="/admin/orders"
              className="flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
              </span>
              {statusCounts.confirmed} new order{statusCounts.confirmed !== 1 ? 's' : ''} to process
            </Link>
          )}
          {stockAlerts.length > 0 && (
            <a
              href="#stock-alerts"
              className="flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm text-red-800 ring-1 ring-red-200 transition hover:bg-red-100"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
              {soldOut > 0 && `${soldOut} sold out · `}
              {stockAlerts.length - soldOut > 0 && `${stockAlerts.length - soldOut} running low`}
              {stockAlerts.length - soldOut === 0 && 'restock needed'}
            </a>
          )}
        </motion.div>
      )}

      {/* Period filter */}
      <motion.div variants={fadeUp} className="flex items-center justify-between gap-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500">Performance</h2>
        <div className="flex rounded-full bg-stone-200/60 p-1" role="tablist" aria-label="Time period">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="tab"
              aria-selected={period === p.value}
              onClick={() => setPeriod(p.value)}
              className={`relative isolate rounded-full px-3 py-1.5 text-xs font-medium transition-colors md:px-4 ${
                period === p.value ? 'text-stone-900' : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              {period === p.value && (
                <motion.span
                  layoutId="dashboard-period"
                  className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              {p.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Kpi
          label="Revenue"
          value={formatNaira(current.revenue)}
          delta={deltas.revenue}
          icon="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z"
        />
        <Kpi
          label="Orders"
          value={current.orders.toLocaleString('en-NG')}
          delta={deltas.orders}
          icon="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
        />
        <Kpi
          label="Avg. order"
          value={formatNaira(current.aov)}
          delta={deltas.aov}
          icon="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
        />
        <Kpi
          label="Items sold"
          value={current.items.toLocaleString('en-NG')}
          delta={deltas.items}
          icon="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"
        />
      </div>

      {/* Chart + pipeline */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenue"
            action={<span className="text-xs text-stone-500">{period ? 'Per day' : 'Per month, last 12 months'}</span>}
          />
          <div className="p-5 md:p-6">
            <RevenueChart buckets={buckets} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Order status"
            action={
              <Link to="/admin/orders" className="text-xs text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline">
                Manage
              </Link>
            }
          />
          <ul className="space-y-4 p-5 md:p-6">
            {STATUSES.map((s) => (
              <li key={s.value}>
                <div className="mb-1.5 flex items-baseline justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${STATUS_DOT[s.value]}`} aria-hidden="true" />
                    <span className="font-medium">{s.label}</span>
                    <span className="hidden text-xs text-stone-400 sm:inline">{s.hint}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{statusCounts[s.value]}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <motion.div
                    className="h-full rounded-full bg-stone-900"
                    initial={{ width: 0 }}
                    animate={{ width: `${(statusCounts[s.value] / maxStatus) * 100}%` }}
                    transition={{ duration: 0.7, ease }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Recent orders + best sellers */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent orders"
            action={
              <Link to="/admin/orders" className="text-xs text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline">
                View all
              </Link>
            }
          />
          {orders.length === 0 ? (
            <p className="p-8 text-center text-sm text-stone-500">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {orders.slice(0, 6).map((order) => {
                const itemCount = (order.items || []).reduce((s, i) => s + (i.quantity || 0), 0);
                const phone = (order.customerPhone || '').replace(/\D/g, '');
                return (
                  <li key={order.id} className="flex items-center gap-3 px-5 py-3.5 md:gap-4 md:px-6">
                    <div className="flex -space-x-3">
                      {(order.items || []).slice(0, 2).map((item, i) => (
                        <img
                          key={i}
                          src={item.image || '/placeholder.png'}
                          alt=""
                          className="h-10 w-10 rounded-lg border-2 border-white bg-stone-100 object-cover"
                        />
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{order.customerName}</p>
                      <p className="truncate text-xs text-stone-500">
                        <span className="font-mono">#{order.id.slice(0, 6).toUpperCase()}</span> · {itemCount} item
                        {itemCount !== 1 ? 's' : ''} · {timeAgo(order.date)}
                      </p>
                    </div>
                    <span className="hidden items-center gap-1.5 text-xs capitalize text-stone-600 sm:flex">
                      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[order.status] || 'bg-stone-400'}`} />
                      {STATUSES.find((s) => s.value === order.status)?.label || order.status}
                    </span>
                    <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatNaira(order.totalPrice || 0)}</span>
                    {phone && (
                      <a
                        href={`https://wa.me/${phone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`WhatsApp ${order.customerName}`}
                        title="Message on WhatsApp"
                        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                        </svg>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Best sellers" action={<span className="text-xs text-stone-500">{PERIODS.find((p) => p.value === period)?.label}</span>} />
          {bestSellers.length === 0 ? (
            <p className="p-8 text-center text-sm text-stone-500">No sales in this period.</p>
          ) : (
            <ol className="divide-y divide-stone-100">
              {bestSellers.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
                  <span className="w-4 text-xs font-semibold tabular-nums text-stone-400">{i + 1}</span>
                  <img src={p.image || '/placeholder.png'} alt="" className="h-10 w-10 rounded-lg bg-stone-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-stone-500 tabular-nums">{formatNaira(p.revenue)}</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {p.units}
                    <span className="ml-0.5 text-xs font-normal text-stone-400">sold</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      {/* Stock alerts + catalogue */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div id="stock-alerts" className="scroll-mt-24" />
          <CardHeader
            title="Stock alerts"
            action={<span className="text-xs text-stone-500">{LOW_STOCK} or fewer left</span>}
          />
          {stockAlerts.length === 0 ? (
            <p className="flex items-center justify-center gap-2 p-8 text-sm text-stone-500">
              <svg className="h-4 w-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
              Everything is well stocked.
            </p>
          ) : (
            <ul className="max-h-96 divide-y divide-stone-100 overflow-y-auto">
              {stockAlerts.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3 md:px-6">
                  <img src={p.images?.[0] || '/placeholder.png'} alt="" className="h-10 w-10 rounded-lg bg-stone-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.low.map((s) => (
                        <span
                          key={s.size}
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            (s.stock || 0) === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {s.size}: {(s.stock || 0) === 0 ? 'sold out' : `${s.stock} left`}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Link
                    to={`/admin/products/edit/${p.id}`}
                    className="flex-shrink-0 rounded-full border border-stone-300 px-3 py-1.5 text-xs font-medium transition-colors hover:border-stone-900"
                  >
                    Restock
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 md:p-6">
          <h2 className="mb-5 font-serif text-lg font-semibold">Catalogue</h2>
          <dl className="space-y-4 text-sm">
            {[
              ['Products', products.length],
              ['In stock', products.length - soldOut],
              ['Sold out', soldOut],
              ['All-time orders', orders.length],
              ['All-time revenue', formatNaira(orders.reduce((s, o) => s + (o.totalPrice || 0), 0))],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between">
                <dt className="text-stone-600">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <Link
            to="/admin/products"
            className="mt-6 block rounded-full border border-stone-300 py-2.5 text-center text-sm font-medium transition-colors hover:border-stone-900"
          >
            Manage products
          </Link>
        </Card>
      </div>
    </motion.div>
  );
};

export default AdminDashboard;
