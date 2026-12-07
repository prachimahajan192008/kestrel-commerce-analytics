import React, { useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { getChannelList, getCustomerDirectory, REFERENCE_NOW } from '../data/commerceData';
import { Order, OrderItem, Product, SalesChannel } from '../types/commerce';
import { formatCurrency } from '../utils/analytics';

interface NewOrderModalProps {
  isOpen: boolean;
  products: Product[];
  nextOrderNum: number;
  onClose: () => void;
  onCreateOrder: (order: Order) => void;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  isOpen,
  products,
  nextOrderNum,
  onClose,
  onCreateOrder,
}) => {
  const customers = useMemo(() => getCustomerDirectory(), []);
  const channels = useMemo(() => getChannelList(), []);

  const [customerId, setCustomerId] = useState(customers[0].id);
  const [channel, setChannel] = useState<SalesChannel>('Direct Web');
  const [quantities, setQuantities] = useState<Record<string, number>>({
    [products[0].id]: 1,
  });

  if (!isOpen) return null;

  const selectedItems: OrderItem[] = products
    .filter((p) => (quantities[p.id] ?? 0) > 0)
    .map((p) => ({
      productId: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      quantity: quantities[p.id],
      unitPrice: p.price,
      imageUrl: p.imageUrl,
      svgVariant: p.svgVariant,
    }));

  const subtotal = selectedItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const shippingCost = subtotal === 0 || subtotal >= 250 || channel === 'Wholesale' ? 0 : 14;
  const tax = Math.round(subtotal * 0.0825 * 100) / 100;
  const total = Math.round((subtotal + shippingCost + tax) * 100) / 100;

  const adjustQty = (productId: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[productId] ?? 0) + delta);
      return { ...prev, [productId]: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) return;

    const cust = customers.find((c) => c.id === customerId) ?? customers[0];
    const newOrder: Order = {
      id: `ord-${nextOrderNum}`,
      orderNumber: `KST-${nextOrderNum}`,
      createdAt: REFERENCE_NOW.toISOString(),
      customerId: cust.id,
      customerName: cust.name,
      customerEmail: cust.email,
      customerRegion: cust.region,
      shippingCity: cust.city,
      channel,
      status: 'Pending',
      paymentMethod: channel === 'Wholesale' ? 'ACH Wire' : 'Visa •••• 4821',
      subtotal,
      shippingCost,
      tax,
      total,
      fulfillmentHours: null,
      items: selectedItems,
      notes: 'Created manually via Operations Console',
    };

    onCreateOrder(newOrder);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-order-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="new-order-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Record New Order
            </h2>
            <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
              KST-{nextOrderNum} · Updates live analytics and inventory
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Customer Account</span>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Sales Channel</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as SalesChannel)}
                className="mt-1.5 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {channels.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Select Products
            </div>
            <div className="mt-2 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {products.map((product) => {
                const qty = quantities[product.id] ?? 0;
                return (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {product.name}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {product.sku} · {formatCurrency(product.price)} · {product.stock} in stock
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustQty(product.id, -1)}
                        disabled={qty === 0}
                        aria-label={`Decrease ${product.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustQty(product.id, 1)}
                        disabled={qty >= product.stock}
                        aria-label={`Increase ${product.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800/60">
            <div className="text-slate-600 dark:text-slate-300">
              <span>Subtotal {formatCurrency(subtotal, 2)}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>Tax {formatCurrency(tax, 2)}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{shippingCost === 0 ? 'Free Shipping' : `Shipping ${formatCurrency(shippingCost)}`}</span>
            </div>
            <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrency(total, 2)}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedItems.length === 0}
              className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Create Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
