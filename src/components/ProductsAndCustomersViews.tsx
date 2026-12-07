import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { Order, Product, TimeframeKey } from '../types/commerce';
import {
  computeCustomerDirectory,
  filterOrdersByWindow,
  formatCurrency,
  formatShortDate,
  TIMEFRAME_DAYS,
} from '../utils/analytics';
import { ProductThumbnail } from './ProductThumbnail';

interface ProductsViewProps {
  products: Product[];
  orders: Order[];
  timeframe: TimeframeKey;
}

export const ProductsView: React.FC<ProductsViewProps> = ({ products, orders, timeframe }) => {
  const productMetrics = useMemo(() => {
    const windowed = filterOrdersByWindow(orders, TIMEFRAME_DAYS[timeframe], 0).filter(
      (o) => o.status !== 'Refunded'
    );
    const salesMap = new Map<string, { units: number; revenue: number }>();
    windowed.forEach((order) => {
      order.items.forEach((item) => {
        const cur = salesMap.get(item.productId) ?? { units: 0, revenue: 0 };
        cur.units += item.quantity;
        cur.revenue += item.quantity * item.unitPrice;
        salesMap.set(item.productId, cur);
      });
    });

    return products
      .map((p) => {
        const sales = salesMap.get(p.id) ?? { units: 0, revenue: 0 };
        const marginPct = Math.round(((p.price - p.cost) / p.price) * 1000) / 10;
        const lowStock = p.stock <= p.reorderPoint;
        return { ...p, ...sales, marginPct, lowStock };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [products, orders, timeframe]);

  return (
    <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Catalog & Inventory Velocity
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          SKU throughput, unit margin, and warehouse stock thresholds
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <th className="py-2.5 pl-5 pr-3">Product</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3 text-right">Unit Price</th>
              <th className="py-2.5 px-3 text-right">Gross Margin</th>
              <th className="py-2.5 px-3 text-right">Units Sold</th>
              <th className="py-2.5 px-3 text-right">Stock Level</th>
              <th className="py-2.5 pl-3 pr-5 text-right">Period Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {productMetrics.map((prod) => (
              <tr key={prod.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="py-3 pl-5 pr-3">
                  <div className="flex items-center gap-3">
                    <ProductThumbnail
                      name={prod.name}
                      imageUrl={prod.imageUrl}
                      svgVariant={prod.svgVariant}
                      className="h-11 w-14"
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {prod.name}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {prod.sku}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{prod.category}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {formatCurrency(prod.price)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {prod.marginPct}%
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {prod.units}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {prod.lowStock ? (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{prod.stock} low</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{prod.stock} units</span>
                    </span>
                  )}
                </td>
                <td className="py-3 pl-3 pr-5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(prod.revenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

interface CustomersViewProps {
  orders: Order[];
  onInspectCustomerOrders: (customerName: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  orders,
  onInspectCustomerOrders,
}) => {
  const [query, setQuery] = useState('');
  const customers = useMemo(() => computeCustomerDirectory(orders), [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    );
  }, [customers, query]);

  return (
    <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Customer Accounts & LTV
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Click any account row to filter their orders in the Order Ledger
          </p>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter accounts..."
            aria-label="Filter customer accounts"
            className="h-9 w-56 rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <th className="py-2.5 pl-5 pr-3">Account</th>
              <th className="py-2.5 px-3">Segment</th>
              <th className="py-2.5 px-3">Primary Channel</th>
              <th className="py-2.5 px-3">Last Order</th>
              <th className="py-2.5 px-3 text-right">Orders</th>
              <th className="py-2.5 px-3 text-right">Avg Order</th>
              <th className="py-2.5 pl-3 pr-5 text-right">Lifetime Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {filtered.map((c) => (
              <tr
                key={c.id}
                onClick={() => onInspectCustomerOrders(c.name)}
                className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <td className="py-3 pl-5 pr-3">
                  <div className="font-medium text-slate-900 dark:text-slate-100">{c.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {c.email} · {c.city}
                  </div>
                </td>
                <td className="py-3 px-3 text-slate-700 dark:text-slate-300">{c.segment}</td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{c.preferredChannel}</td>
                <td className="py-3 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {formatShortDate(c.lastOrderDate)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {c.orderCount}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {formatCurrency(c.avgOrderValue)}
                </td>
                <td className="py-3 pl-3 pr-5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(c.lifetimeValue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
