import { REFERENCE_NOW } from '../data/commerceData';
import {
  CustomerSummary,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  SalesChannel,
  TimeframeKey,
  TimeSeriesPoint,
} from '../types/commerce';

export const TIMEFRAME_DAYS: Record<TimeframeKey, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '12m': 365,
};

export const TIMEFRAME_LABELS: Record<TimeframeKey, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '12m': 'Last 12 months',
};

export function formatCurrency(amount: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function filterOrdersByWindow(
  orders: Order[],
  days: number,
  offsetDays = 0,
  anchor = REFERENCE_NOW
): Order[] {
  const endMs = anchor.getTime() - offsetDays * 86400000;
  const startMs = endMs - days * 86400000;
  return orders.filter((order) => {
    const t = new Date(order.createdAt).getTime();
    return t >= startMs && t <= endMs;
  });
}

export interface KpiSummary {
  grossRevenue: number;
  revenueDeltaPct: number;
  totalOrders: number;
  ordersDeltaPct: number;
  avgOrderValue: number;
  aovDeltaPct: number;
  fulfillmentRate: number;
  refundRate: number;
  avgFulfillmentHours: number;
  netMarginPct: number;
}

function pctChange(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function computeKpis(orders: Order[], timeframe: TimeframeKey, products: Product[]): KpiSummary {
  const days = TIMEFRAME_DAYS[timeframe];
  const current = filterOrdersByWindow(orders, days, 0);
  const previous = filterOrdersByWindow(orders, days, days);

  const nonRefundedCurrent = current.filter((o) => o.status !== 'Refunded');
  const nonRefundedPrev = previous.filter((o) => o.status !== 'Refunded');

  const grossRevenue = nonRefundedCurrent.reduce((sum, o) => sum + o.total, 0);
  const prevRevenue = nonRefundedPrev.reduce((sum, o) => sum + o.total, 0);

  const totalOrders = current.length;
  const prevOrders = previous.length;

  const avgOrderValue = nonRefundedCurrent.length > 0 ? grossRevenue / nonRefundedCurrent.length : 0;
  const prevAov = nonRefundedPrev.length > 0 ? prevRevenue / nonRefundedPrev.length : 0;

  const fulfilledCount = current.filter((o) => o.status === 'Delivered' || o.status === 'Shipped').length;
  const fulfillmentRate = totalOrders > 0 ? (fulfilledCount / totalOrders) * 100 : 0;

  const refundedCount = current.filter((o) => o.status === 'Refunded').length;
  const refundRate = totalOrders > 0 ? (refundedCount / totalOrders) * 100 : 0;

  const timedOrders = current.filter((o) => o.fulfillmentHours !== null);
  const avgFulfillmentHours =
    timedOrders.length > 0
      ? timedOrders.reduce((s, o) => s + (o.fulfillmentHours ?? 0), 0) / timedOrders.length
      : 0;

  const costMap = new Map(products.map((p) => [p.id, p.cost]));
  let totalSubtotal = 0;
  let totalCost = 0;
  nonRefundedCurrent.forEach((order) => {
    totalSubtotal += order.subtotal;
    order.items.forEach((item) => {
      totalCost += (costMap.get(item.productId) ?? item.unitPrice * 0.4) * item.quantity;
    });
  });
  const netMarginPct = totalSubtotal > 0 ? ((totalSubtotal - totalCost) / totalSubtotal) * 100 : 0;

  return {
    grossRevenue,
    revenueDeltaPct: pctChange(grossRevenue, prevRevenue),
    totalOrders,
    ordersDeltaPct: pctChange(totalOrders, prevOrders),
    avgOrderValue,
    aovDeltaPct: pctChange(avgOrderValue, prevAov),
    fulfillmentRate,
    refundRate,
    avgFulfillmentHours,
    netMarginPct,
  };
}

export function buildTimeSeries(orders: Order[], timeframe: TimeframeKey): TimeSeriesPoint[] {
  const days = TIMEFRAME_DAYS[timeframe];
  const windowed = filterOrdersByWindow(orders, days, 0);

  if (timeframe === '7d') {
    const points: TimeSeriesPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(REFERENCE_NOW.getTime() - i * 86400000);
      const key = day.toISOString().slice(0, 10);
      const label = day.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
      const dayOrders = windowed.filter((o) => o.createdAt.slice(0, 10) === key);
      const active = dayOrders.filter((o) => o.status !== 'Refunded');
      const revenue = active.reduce((s, o) => s + o.total, 0);
      points.push({
        key,
        label,
        revenue: Math.round(revenue),
        orders: dayOrders.length,
        avgOrderValue: active.length ? Math.round(revenue / active.length) : 0,
        refunds: dayOrders.filter((o) => o.status === 'Refunded').length,
      });
    }
    return points;
  }

  if (timeframe === '30d') {
    // 10 buckets of 3 days
    const points: TimeSeriesPoint[] = [];
    for (let b = 9; b >= 0; b--) {
      const endMs = REFERENCE_NOW.getTime() - b * 3 * 86400000;
      const startMs = endMs - 3 * 86400000;
      const bucketOrders = windowed.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t > startMs && t <= endMs;
      });
      const active = bucketOrders.filter((o) => o.status !== 'Refunded');
      const revenue = active.reduce((s, o) => s + o.total, 0);
      const endDate = new Date(endMs);
      points.push({
        key: `b-${b}`,
        label: endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        revenue: Math.round(revenue),
        orders: bucketOrders.length,
        avgOrderValue: active.length ? Math.round(revenue / active.length) : 0,
        refunds: bucketOrders.filter((o) => o.status === 'Refunded').length,
      });
    }
    return points;
  }

  if (timeframe === '90d') {
    // 12 weekly buckets
    const points: TimeSeriesPoint[] = [];
    for (let w = 11; w >= 0; w--) {
      const endMs = REFERENCE_NOW.getTime() - w * 7.5 * 86400000;
      const startMs = endMs - 7.5 * 86400000;
      const bucketOrders = windowed.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t > startMs && t <= endMs;
      });
      const active = bucketOrders.filter((o) => o.status !== 'Refunded');
      const revenue = active.reduce((s, o) => s + o.total, 0);
      const endDate = new Date(endMs);
      points.push({
        key: `w-${w}`,
        label: endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        revenue: Math.round(revenue),
        orders: bucketOrders.length,
        avgOrderValue: active.length ? Math.round(revenue / active.length) : 0,
        refunds: bucketOrders.filter((o) => o.status === 'Refunded').length,
      });
    }
    return points;
  }

  // 12m: 12 monthly buckets
  const points: TimeSeriesPoint[] = [];
  for (let m = 11; m >= 0; m--) {
    const d = new Date(Date.UTC(REFERENCE_NOW.getUTCFullYear(), REFERENCE_NOW.getUTCMonth() - m, 1));
    const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const monthOrders = windowed.filter((o) => o.createdAt.slice(0, 7) === ym);
    const active = monthOrders.filter((o) => o.status !== 'Refunded');
    const revenue = active.reduce((s, o) => s + o.total, 0);
    points.push({
      key: ym,
      label,
      revenue: Math.round(revenue),
      orders: monthOrders.length,
      avgOrderValue: active.length ? Math.round(revenue / active.length) : 0,
      refunds: monthOrders.filter((o) => o.status === 'Refunded').length,
    });
  }
  return points;
}

export function computeStatusBreakdown(orders: Order[], timeframe: TimeframeKey) {
  const windowed = filterOrdersByWindow(orders, TIMEFRAME_DAYS[timeframe], 0);
  const statuses: OrderStatus[] = ['Delivered', 'Shipped', 'Processing', 'Pending', 'Refunded'];
  const total = windowed.length || 1;
  return statuses.map((status) => {
    const subset = windowed.filter((o) => o.status === status);
    const revenue = subset.reduce((s, o) => s + o.total, 0);
    return {
      status,
      count: subset.length,
      pct: Math.round((subset.length / total) * 1000) / 10,
      revenue,
    };
  });
}

export function computeChannelBreakdown(orders: Order[], timeframe: TimeframeKey) {
  const windowed = filterOrdersByWindow(orders, TIMEFRAME_DAYS[timeframe], 0).filter(
    (o) => o.status !== 'Refunded'
  );
  const channels: SalesChannel[] = ['Direct Web', 'Mobile App', 'Wholesale', 'Marketplace'];
  const totalRevenue = windowed.reduce((s, o) => s + o.total, 0) || 1;
  return channels
    .map((channel) => {
      const subset = windowed.filter((o) => o.channel === channel);
      const revenue = subset.reduce((s, o) => s + o.total, 0);
      return {
        channel,
        orders: subset.length,
        revenue,
        sharePct: Math.round((revenue / totalRevenue) * 1000) / 10,
        aov: subset.length ? Math.round(revenue / subset.length) : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeCategoryBreakdown(orders: Order[], timeframe: TimeframeKey) {
  const windowed = filterOrdersByWindow(orders, TIMEFRAME_DAYS[timeframe], 0).filter(
    (o) => o.status !== 'Refunded'
  );
  const categories: ProductCategory[] = ['Audio', 'Lighting', 'Workspace', 'Tableware'];
  const map = new Map<ProductCategory, { revenue: number; units: number }>();
  categories.forEach((c) => map.set(c, { revenue: 0, units: 0 }));

  windowed.forEach((order) => {
    order.items.forEach((item) => {
      const entry = map.get(item.category);
      if (entry) {
        entry.revenue += item.unitPrice * item.quantity;
        entry.units += item.quantity;
      }
    });
  });

  const totalRev = Array.from(map.values()).reduce((s, v) => s + v.revenue, 0) || 1;
  return categories
    .map((category) => {
      const entry = map.get(category)!;
      return {
        category,
        revenue: entry.revenue,
        units: entry.units,
        sharePct: Math.round((entry.revenue / totalRev) * 1000) / 10,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeCustomerDirectory(orders: Order[]): CustomerSummary[] {
  const byCustomer = new Map<string, Order[]>();
  orders.forEach((order) => {
    const existing = byCustomer.get(order.customerId) ?? [];
    existing.push(order);
    byCustomer.set(order.customerId, existing);
  });

  const summaries: CustomerSummary[] = [];
  byCustomer.forEach((custOrders, id) => {
    const sorted = [...custOrders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const activeOrders = sorted.filter((o) => o.status !== 'Refunded');
    const lifetimeValue = activeOrders.reduce((s, o) => s + o.total, 0);
    const avgOrderValue = activeOrders.length ? lifetimeValue / activeOrders.length : 0;

    const channelCounts = new Map<SalesChannel, number>();
    sorted.forEach((o) => channelCounts.set(o.channel, (channelCounts.get(o.channel) ?? 0) + 1));
    let preferredChannel: SalesChannel = 'Direct Web';
    let maxCount = 0;
    channelCounts.forEach((cnt, ch) => {
      if (cnt > maxCount) {
        maxCount = cnt;
        preferredChannel = ch;
      }
    });

    const hasWholesale = sorted.some((o) => o.channel === 'Wholesale');
    const segment: CustomerSummary['segment'] = hasWholesale
      ? 'Enterprise'
      : sorted.length >= 4
        ? 'Repeat Buyer'
        : 'New Buyer';

    summaries.push({
      id,
      name: sorted[0].customerName,
      email: sorted[0].customerEmail,
      region: sorted[0].customerRegion,
      city: sorted[0].shippingCity,
      segment,
      orderCount: sorted.length,
      lifetimeValue,
      avgOrderValue,
      lastOrderDate: sorted[0].createdAt,
      preferredChannel,
    });
  });

  return summaries.sort((a, b) => b.lifetimeValue - a.lifetimeValue);
}

export function exportOrdersToCsv(orders: Order[]): void {
  const headers = [
    'Order Number',
    'Date',
    'Customer',
    'Email',
    'City',
    'Region',
    'Channel',
    'Status',
    'Items',
    'Subtotal',
    'Shipping',
    'Tax',
    'Total',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = orders.map((o) => [
    o.orderNumber,
    o.createdAt.slice(0, 10),
    o.customerName,
    o.customerEmail,
    o.shippingCity,
    o.customerRegion,
    o.channel,
    o.status,
    o.items.map((i) => `${i.quantity}x ${i.sku}`).join(' | '),
    o.subtotal.toFixed(2),
    o.shippingCost.toFixed(2),
    o.tax.toFixed(2),
    o.total.toFixed(2),
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kestrel-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
