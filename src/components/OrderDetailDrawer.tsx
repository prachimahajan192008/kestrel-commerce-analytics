import React, { useEffect } from 'react';
import { Check, CreditCard, MapPin, Package, RotateCcw, Truck, X } from 'lucide-react';
import { Order, OrderStatus } from '../types/commerce';
import { formatCurrency, formatDateTime } from '../utils/analytics';
import { ProductThumbnail } from './ProductThumbnail';
import { StatusLabel } from './StatusLabel';

interface OrderDetailDrawerProps {
  order: Order | null;
  onClose: () => void;
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const NEXT_ACTIONS: Record<OrderStatus, Array<{ label: string; next: OrderStatus; primary?: boolean }>> = {
  Pending: [
    { label: 'Begin Processing', next: 'Processing', primary: true },
    { label: 'Issue Refund', next: 'Refunded' },
  ],
  Processing: [
    { label: 'Mark Shipped', next: 'Shipped', primary: true },
    { label: 'Issue Refund', next: 'Refunded' },
  ],
  Shipped: [
    { label: 'Confirm Delivered', next: 'Delivered', primary: true },
    { label: 'Issue Refund', next: 'Refunded' },
  ],
  Delivered: [{ label: 'Issue Refund', next: 'Refunded' }],
  Refunded: [{ label: 'Reopen as Processing', next: 'Processing' }],
};

export const OrderDetailDrawer: React.FC<OrderDetailDrawerProps> = ({
  order,
  onClose,
  onUpdateStatus,
}) => {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const actions = NEXT_ACTIONS[order.status];
  const stageIndex =
    order.status === 'Pending'
      ? 1
      : order.status === 'Processing'
        ? 2
        : order.status === 'Shipped'
          ? 3
          : order.status === 'Delivered'
            ? 4
            : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-drawer-title"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-3">
              <h2
                id="order-drawer-title"
                className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {order.orderNumber}
              </h2>
              <StatusLabel status={order.status} />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Placed {formatDateTime(order.createdAt)}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{order.channel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Fulfillment Milestones */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Fulfillment Progress
            </h3>
            {order.status === 'Refunded' ? (
              <div className="mt-3 flex items-center gap-2.5 rounded-md border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>Order refunded and excluded from net revenue calculations.</span>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
                {[
                  { label: 'Placed', step: 1, icon: Check },
                  { label: 'Packed', step: 2, icon: Package },
                  { label: 'Shipped', step: 3, icon: Truck },
                  { label: 'Delivered', step: 4, icon: Check },
                ].map((milestone) => {
                  const done = stageIndex >= milestone.step;
                  const Icon = milestone.icon;
                  return (
                    <div key={milestone.label} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          done ? 'bg-blue-600 dark:bg-blue-500' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                      <div
                        className={`flex items-center gap-1 text-[11px] font-medium ${
                          done
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span>{milestone.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer & Payment */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Customer</h3>
              <p className="mt-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                {order.customerName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{order.customerEmail}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  {order.shippingCity}, {order.customerRegion}
                </span>
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Payment & Dispatch
              </h3>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                <span>{order.paymentMethod}</span>
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Fulfillment time:{' '}
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {order.fulfillmentHours !== null ? `${order.fulfillmentHours} hrs` : 'Awaiting dispatch'}
                </span>
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Line Items ({order.items.reduce((s, i) => s + i.quantity, 0)} units)
            </h3>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {order.items.map((item) => (
                <div key={item.sku} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductThumbnail
                      name={item.name}
                      imageUrl={item.imageUrl}
                      svgVariant={item.svgVariant}
                      className="h-11 w-14"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {item.sku} · {item.quantity} × {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                  </div>
                  <div className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {formatCurrency(item.unitPrice * item.quantity, 2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Financial Totals */}
          <div className="border-t border-slate-100 pt-4 space-y-2 text-xs dark:border-slate-800">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatCurrency(order.subtotal, 2)}</span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">
                {order.shippingCost === 0 ? 'Complimentary' : formatCurrency(order.shippingCost, 2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Estimated Tax</span>
              <span className="font-mono tabular-nums">{formatCurrency(order.tax, 2)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
              <span>Order Total</span>
              <span className="font-mono tabular-nums">{formatCurrency(order.total, 2)}</span>
            </div>
          </div>

          {order.notes && (
            <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <span className="font-medium text-slate-800 dark:text-slate-200">Order note: </span>
              {order.notes}
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/80">
          {actions.map((action) => (
            <button
              key={action.next}
              type="button"
              onClick={() => onUpdateStatus(order.id, action.next)}
              className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                action.primary
                  ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
};
