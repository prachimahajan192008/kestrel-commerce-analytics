import React from 'react';
import { ArrowRight } from 'lucide-react';
import { OrderStatus } from '../types/commerce';
import { formatCurrency } from '../utils/analytics';
import { StatusLabel } from './StatusLabel';

interface StatusBreakdownItem {
  status: OrderStatus;
  count: number;
  pct: number;
  revenue: number;
}

interface ChannelBreakdownItem {
  channel: string;
  orders: number;
  revenue: number;
  sharePct: number;
  aov: number;
}

interface CategoryBreakdownItem {
  category: string;
  revenue: number;
  units: number;
  sharePct: number;
}

interface FulfillmentFunnelCardProps {
  items: StatusBreakdownItem[];
  onSelectStatus: (status: OrderStatus) => void;
}

const STATUS_BAR_COLOR: Record<OrderStatus, string> = {
  Delivered: 'bg-emerald-600 dark:bg-emerald-500',
  Shipped: 'bg-blue-600 dark:bg-blue-500',
  Processing: 'bg-amber-500 dark:bg-amber-400',
  Pending: 'bg-slate-400 dark:bg-slate-500',
  Refunded: 'bg-rose-600 dark:bg-rose-500',
};

export const FulfillmentFunnelCard: React.FC<FulfillmentFunnelCardProps> = ({
  items,
  onSelectStatus,
}) => {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Fulfillment Distribution
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Click any stage to inspect matching orders
        </p>
      </div>

      {/* Stacked proportional strip */}
      <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
        {items.map((item) =>
          item.pct > 0 ? (
            <div
              key={item.status}
              style={{ width: `${item.pct}%` }}
              className={`${STATUS_BAR_COLOR[item.status]} transition-opacity hover:opacity-85`}
              title={`${item.status}: ${item.count} orders (${item.pct}%)`}
            />
          ) : null
        )}
      </div>

      <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
        {items.map((item) => (
          <button
            key={item.status}
            type="button"
            onClick={() => onSelectStatus(item.status)}
            className="group flex w-full items-center justify-between py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 px-1.5 -mx-1.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <StatusLabel status={item.status} />
            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              <span className="text-slate-500 dark:text-slate-400">{item.pct}%</span>
              <span className="w-8 text-right font-medium text-slate-900 dark:text-slate-100">
                {item.count}
              </span>
              <span className="w-20 text-right text-slate-600 dark:text-slate-300">
                {formatCurrency(item.revenue)}
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

interface ChannelCategoryGridProps {
  channels: ChannelBreakdownItem[];
  categories: CategoryBreakdownItem[];
}

export const ChannelCategoryGrid: React.FC<ChannelCategoryGridProps> = ({
  channels,
  categories,
}) => {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Sales Channels */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Revenue by Sales Channel
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Gross net-of-refund volume and channel AOV
          </p>
        </div>

        <div className="mt-4 space-y-4">
          {channels.map((ch) => (
            <div key={ch.channel}>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">{ch.channel}</span>
                <div className="flex items-center gap-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400 dark:text-slate-500">
                    {ch.orders} orders · AOV {formatCurrency(ch.aov)}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(ch.revenue)}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                    style={{ width: `${Math.max(ch.sharePct, 2)}%` }}
                  />
                </div>
                <span className="w-11 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {ch.sharePct}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Product Categories */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Performance
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Product line contribution and unit throughput
          </p>
        </div>

        <div className="mt-4 space-y-4">
          {categories.map((cat) => (
            <div key={cat.category}>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {cat.category}
                </span>
                <div className="flex items-center gap-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400 dark:text-slate-500">{cat.units} units</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(cat.revenue)}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-slate-800 dark:bg-slate-300"
                    style={{ width: `${Math.max(cat.sharePct, 2)}%` }}
                  />
                </div>
                <span className="w-11 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {cat.sharePct}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
