import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { Order, OrderStatus, SalesChannel } from '../types/commerce';
import { formatCurrency, formatShortDate } from '../utils/analytics';
import { StatusLabel } from './StatusLabel';

type SortField = 'createdAt' | 'total' | 'items';
type SortDirection = 'asc' | 'desc';

interface OrdersTableProps {
  orders: Order[];
  statusFilter: OrderStatus | 'All';
  onStatusFilterChange: (status: OrderStatus | 'All') => void;
  channelFilter: SalesChannel | 'All';
  onChannelFilterChange: (channel: SalesChannel | 'All') => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onSelectOrder: (order: Order) => void;
  selectedOrderId?: string;
  isLoading?: boolean;
  compact?: boolean;
  onOpenNewOrder?: () => void;
}

const STATUS_TABS: Array<OrderStatus | 'All'> = [
  'All',
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Refunded',
];

const CHANNELS: Array<SalesChannel | 'All'> = [
  'All',
  'Direct Web',
  'Mobile App',
  'Wholesale',
  'Marketplace',
];

export const OrdersTable: React.FC<OrdersTableProps> = ({
  orders,
  statusFilter,
  onStatusFilterChange,
  channelFilter,
  onChannelFilterChange,
  searchQuery,
  onSearchQueryChange,
  onSelectOrder,
  selectedOrderId,
  isLoading = false,
  compact = false,
  onOpenNewOrder,
}) => {
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);

  const pageSize = compact ? 8 : 14;

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (channelFilter !== 'All' && order.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q) ||
        order.shippingCity.toLowerCase().includes(q) ||
        order.items.some(
          (i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)
        )
      );
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'createdAt') {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortField === 'total') {
        cmp = a.total - b.total;
      } else {
        const countA = a.items.reduce((s, i) => s + i.quantity, 0);
        const countB = b.items.reduce((s, i) => s + i.quantity, 0);
        cmp = countA - countB;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [orders, statusFilter, channelFilter, searchQuery, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
    );
  };

  const hasActiveFilters =
    statusFilter !== 'All' || channelFilter !== 'All' || searchQuery.trim() !== '';

  const resetFilters = () => {
    onStatusFilterChange('All');
    onChannelFilterChange('All');
    onSearchQueryChange('');
    setPage(1);
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 p-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {compact ? 'Recent Orders' : 'Order Ledger'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {filteredAndSorted.length} matching {filteredAndSorted.length === 1 ? 'order' : 'orders'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  onSearchQueryChange(e.target.value);
                  setPage(1);
                }}
                placeholder="Search order #, customer, SKU..."
                aria-label="Search orders"
                className="h-9 w-64 rounded-md border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchQueryChange('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={channelFilter}
              onChange={(e) => {
                onChannelFilterChange(e.target.value as SalesChannel | 'All');
                setPage(1);
              }}
              aria-label="Filter by sales channel"
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {CHANNELS.map((ch) => (
                <option key={ch} value={ch}>
                  {ch === 'All' ? 'All Channels' : ch}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Segmented Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-800"
            role="tablist"
            aria-label="Filter orders by status"
          >
            {STATUS_TABS.map((st) => (
              <button
                key={st}
                type="button"
                role="tab"
                aria-selected={statusFilter === st}
                onClick={() => {
                  onStatusFilterChange(st);
                  setPage(1);
                }}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 p-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between py-3 animate-pulse">
                <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : pageRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No orders match your current filters
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Adjust your search terms, channel filter, or order status selection to inspect transactions.
            </p>
            <div className="mt-4 flex items-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Clear Filters
                </button>
              )}
              {onOpenNewOrder && (
                <button
                  type="button"
                  onClick={onOpenNewOrder}
                  className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Create Order
                </button>
              )}
            </div>
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Order</th>
                <th className="py-2.5 px-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('createdAt')}
                    className="inline-flex items-center gap-1 font-medium hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <span>Date</span>
                    {renderSortIcon('createdAt')}
                  </button>
                </th>
                <th className="py-2.5 px-3 whitespace-nowrap">Customer</th>
                <th className="py-2.5 px-3 whitespace-nowrap hidden md:table-cell">Channel</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap hidden sm:table-cell">
                  <button
                    type="button"
                    onClick={() => toggleSort('items')}
                    className="inline-flex items-center justify-end gap-1 font-medium hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <span>Units</span>
                    {renderSortIcon('items')}
                  </button>
                </th>
                <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('total')}
                    className="inline-flex items-center justify-end gap-1 font-medium hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <span>Total</span>
                    {renderSortIcon('total')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {pageRows.map((order) => {
                const unitCount = order.items.reduce((s, i) => s + i.quantity, 0);
                const isSelected = selectedOrderId === order.id;
                return (
                  <tr
                    key={order.id}
                    onClick={() => onSelectOrder(order)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectOrder(order);
                      }
                    }}
                    className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:bg-blue-50/60 dark:focus-visible:bg-blue-950/30 ${
                      isSelected ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-3 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatShortDate(order.createdAt)}
                    </td>
                    <td className="py-2.5 px-3 max-w-[200px]">
                      <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {order.customerName}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {order.shippingCity} · {order.customerRegion}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap hidden md:table-cell">
                      {order.channel}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StatusLabel status={order.status} />
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 hidden sm:table-cell">
                      {unitCount}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatCurrency(order.total, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      {filteredAndSorted.length > pageSize && (
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 px-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded border border-slate-200 px-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
