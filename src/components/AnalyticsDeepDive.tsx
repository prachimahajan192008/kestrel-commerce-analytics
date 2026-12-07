import React, { useMemo } from 'react';
import { Order, TimeframeKey } from '../types/commerce';
import {
  filterOrdersByWindow,
  formatCurrency,
  TIMEFRAME_DAYS,
  TIMEFRAME_LABELS,
} from '../utils/analytics';

interface AnalyticsDeepDiveProps {
  orders: Order[];
  timeframe: TimeframeKey;
}

export const AnalyticsDeepDive: React.FC<AnalyticsDeepDiveProps> = ({ orders, timeframe }) => {
  const windowed = useMemo(
    () => filterOrdersByWindow(orders, TIMEFRAME_DAYS[timeframe], 0),
    [orders, timeframe]
  );

  const latencyBuckets = useMemo(() => {
    const timed = windowed.filter((o) => o.fulfillmentHours !== null);
    const defs = [
      { label: 'Under 12h', min: 0, max: 12 },
      { label: '12h – 24h', min: 12, max: 24 },
      { label: '24h – 36h', min: 24, max: 36 },
      { label: '36h+', min: 36, max: Infinity },
    ];
    const total = timed.length || 1;
    return defs.map((b) => {
      const count = timed.filter(
        (o) => (o.fulfillmentHours ?? 0) >= b.min && (o.fulfillmentHours ?? 0) < b.max
      ).length;
      return {
        label: b.label,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [windowed]);

  const regionalStats = useMemo(() => {
    const regions = ['North America', 'Europe', 'Asia Pacific', 'Middle East'];
    const active = windowed.filter((o) => o.status !== 'Refunded');
    const totalRev = active.reduce((s, o) => s + o.total, 0) || 1;
    return regions
      .map((region) => {
        const sub = active.filter((o) => o.customerRegion === region);
        const revenue = sub.reduce((s, o) => s + o.total, 0);
        return {
          region,
          orders: sub.length,
          revenue,
          sharePct: Math.round((revenue / totalRev) * 1000) / 10,
          aov: sub.length ? revenue / sub.length : 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [windowed]);

  const cohortStats = useMemo(() => {
    const customerCounts = new Map<string, number>();
    orders.forEach((o) => customerCounts.set(o.customerId, (customerCounts.get(o.customerId) ?? 0) + 1));

    const active = windowed.filter((o) => o.status !== 'Refunded');
    let repeatRev = 0;
    let repeatOrders = 0;
    let firstTimeRev = 0;
    let firstTimeOrders = 0;

    active.forEach((o) => {
      const totalCustOrders = customerCounts.get(o.customerId) ?? 1;
      if (totalCustOrders >= 3) {
        repeatRev += o.total;
        repeatOrders += 1;
      } else {
        firstTimeRev += o.total;
        firstTimeOrders += 1;
      }
    });

    const totalOrders = repeatOrders + firstTimeOrders || 1;
    return {
      repeatOrders,
      repeatRev,
      repeatPct: Math.round((repeatOrders / totalOrders) * 1000) / 10,
      firstTimeOrders,
      firstTimeRev,
      firstTimePct: Math.round((firstTimeOrders / totalOrders) * 1000) / 10,
    };
  }, [orders, windowed]);

  const maxBucketCount = Math.max(...latencyBuckets.map((b) => b.count), 1);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Fulfillment SLA Latency Distribution */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Dispatch SLA Distribution
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Order-to-carrier handoff latency · {TIMEFRAME_LABELS[timeframe]}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-4 items-end gap-4 h-44 px-2">
            {latencyBuckets.map((bucket) => {
              const barHeight = Math.max((bucket.count / maxBucketCount) * 100, 6);
              return (
                <div key={bucket.label} className="flex h-full flex-col items-center justify-end gap-2">
                  <div className="text-xs font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                    {bucket.count} ({bucket.pct}%)
                  </div>
                  <div className="w-full max-w-[64px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t bg-blue-600/90 transition-all dark:bg-blue-500/90"
                      style={{ height: `${barHeight}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {bucket.label}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Repeat Buyer Cohort */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Buyer Retention Split
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Returning accounts (3+ lifetime orders) vs. newer cohorts
            </p>
          </div>

          <div className="mt-5 space-y-5">
            <div className="flex h-3 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
              <div
                className="bg-slate-900 dark:bg-slate-200"
                style={{ width: `${cohortStats.repeatPct}%` }}
              />
              <div
                className="bg-blue-600 dark:bg-blue-500"
                style={{ width: `${cohortStats.firstTimePct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">Returning Accounts</div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {cohortStats.repeatPct}%
                </div>
                <div className="mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {cohortStats.repeatOrders} orders · {formatCurrency(cohortStats.repeatRev)}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">Newer Cohorts</div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {cohortStats.firstTimePct}%
                </div>
                <div className="mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {cohortStats.firstTimeOrders} orders · {formatCurrency(cohortStats.firstTimeRev)}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Regional Breakdown Table */}
      <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Regional Fulfillment & Revenue
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Geographic demand concentration across active territories
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <th className="py-2.5 pl-5 pr-3">Region</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Avg Order Value</th>
                <th className="py-2.5 px-3 text-right">Revenue Share</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Gross Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {regionalStats.map((row) => (
                <tr key={row.region} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 pl-5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                    {row.region}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.orders}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatCurrency(row.aov)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.sharePct}%
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(row.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
