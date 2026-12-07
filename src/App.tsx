import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Box,
  Download,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  ShoppingBag,
  Sun,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { AnalyticsDeepDive } from './components/AnalyticsDeepDive';
import { ChannelCategoryGrid, FulfillmentFunnelCard } from './components/ChannelCategoryPanels';
import { NewOrderModal } from './components/NewOrderModal';
import { OrderDetailDrawer } from './components/OrderDetailDrawer';
import { OrdersTable } from './components/OrdersTable';
import { CustomersView, ProductsView } from './components/ProductsAndCustomersViews';
import { RevenueOrdersChart } from './components/RevenueOrdersChart';
import { INITIAL_ORDERS, OPS_AVATAR_PATH, PRODUCTS } from './data/commerceData';
import {
  NavSection,
  Order,
  OrderStatus,
  Product,
  SalesChannel,
  TimeframeKey,
} from './types/commerce';
import {
  buildTimeSeries,
  computeCategoryBreakdown,
  computeChannelBreakdown,
  computeKpis,
  computeStatusBreakdown,
  exportOrdersToCsv,
  filterOrdersByWindow,
  formatCurrency,
  TIMEFRAME_DAYS,
  TIMEFRAME_LABELS,
} from './utils/analytics';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'products', label: 'Products', icon: Box },
  { id: 'customers', label: 'Customers', icon: Users },
];

const TIMEFRAMES: Array<{ id: TimeframeKey; label: string }> = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: '12m', label: '12M' },
];

const SECTION_DESCRIPTIONS: Record<NavSection, string> = {
  overview: 'Executive revenue pulse, fulfillment velocity, and recent transactions.',
  orders: 'Searchable order ledger with live status transitions and line-item inspection.',
  analytics: 'Channel attribution, regional demand, dispatch SLA latency, and buyer retention.',
  products: 'Catalog SKU velocity, unit margins, and warehouse stock thresholds.',
  customers: 'Account lifetime value, purchasing frequency, and channel preferences.',
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30d');

  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);

  // Table filter state
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [channelFilter, setChannelFilter] = useState<SalesChannel | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const kpis = useMemo(() => computeKpis(orders, timeframe, products), [orders, timeframe, products]);
  const timeSeries = useMemo(() => buildTimeSeries(orders, timeframe), [orders, timeframe]);
  const statusBreakdown = useMemo(
    () => computeStatusBreakdown(orders, timeframe),
    [orders, timeframe]
  );
  const channelBreakdown = useMemo(
    () => computeChannelBreakdown(orders, timeframe),
    [orders, timeframe]
  );
  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(orders, timeframe),
    [orders, timeframe]
  );

  const windowedOrders = useMemo(
    () => filterOrdersByWindow(orders, TIMEFRAME_DAYS[timeframe], 0),
    [orders, timeframe]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const nextOrderNum = useMemo(() => {
    const maxNum = orders.reduce((max, o) => {
      const parsed = parseInt(o.orderNumber.replace('KST-', ''), 10);
      return Number.isNaN(parsed) ? max : Math.max(max, parsed);
    }, 10840);
    return maxNum + 1;
  }, [orders]);

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const fulfillmentHours =
          nextStatus === 'Pending'
            ? null
            : o.fulfillmentHours !== null
              ? o.fulfillmentHours
              : 14.5;
        return { ...o, status: nextStatus, fulfillmentHours };
      })
    );
  };

  const handleCreateOrder = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
    setProducts((prev) =>
      prev.map((p) => {
        const line = newOrder.items.find((i) => i.productId === p.id);
        if (!line) return p;
        return { ...p, stock: Math.max(0, p.stock - line.quantity) };
      })
    );
    setSelectedOrderId(newOrder.id);
  };

  const handleSelectFunnelStatus = (status: OrderStatus) => {
    setStatusFilter(status);
    setActiveNav('orders');
  };

  const handleInspectCustomerOrders = (customerName: string) => {
    setSearchQuery(customerName);
    setStatusFilter('All');
    setChannelFilter('All');
    setActiveNav('orders');
  };

  const activeNavTitle = NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? 'Overview';

  const ordersForExport = activeNav === 'orders' ? orders : windowedOrders;

  const renderDelta = (pct: number) => {
    const positive = pct >= 0;
    const Icon = positive ? TrendingUp : TrendingDown;
    return (
      <span
        className={`inline-flex items-center gap-1 font-mono text-xs tabular-nums ${
          positive ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
        }`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {positive ? '+' : ''}
          {pct}%
        </span>
      </span>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Kestrel Commerce
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="p-3 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer: Operator Profile & Theme Switch */}
      <div className="border-t border-slate-200 p-4 space-y-3 dark:border-slate-800">
        <div className="flex items-center gap-3">
          {!avatarError ? (
            <img
              src={OPS_AVATAR_PATH}
              alt="Claire Lin"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200 shrink-0">
              CL
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              Claire Lin
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              VP of Operations
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDarkMode((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>{darkMode ? 'Dark Workspace' : 'Light Workspace'}</span>
          {darkMode ? (
            <Moon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <Sun className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 flex bg-slate-950/40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              className="h-full w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar Contract: Breadcrumb on left, 1-2 primary actions on right */}
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-4 w-4" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs truncate">
                <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  Kestrel Commerce
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {activeNavTitle}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => exportOrdersToCsv(ordersForExport)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setIsNewOrderOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Order</span>
              </button>
            </div>
          </header>

          {/* Main Workspace Content */}
          <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-6">
            {/* Workspace Heading & Timeframe Toolbar */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                  {activeNavTitle}
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {SECTION_DESCRIPTIONS[activeNav]}
                </p>
              </div>

              {activeNav !== 'customers' && (
                <div
                  className="flex items-center gap-1 rounded-md bg-slate-200/70 p-1 dark:bg-slate-800"
                  role="tablist"
                  aria-label="Analytics timeframe"
                >
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf.id}
                      type="button"
                      role="tab"
                      aria-selected={timeframe === tf.id}
                      onClick={() => setTimeframe(tf.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        timeframe === tf.id
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* KPI Strip on Overview & Analytics */}
            {(activeNav === 'overview' || activeNav === 'analytics') && (
              <section
                aria-label="Key performance metrics"
                className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="p-5 sm:border-b lg:border-b-0 border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Gross Revenue
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                      {formatCurrency(kpis.grossRevenue)}
                    </span>
                    {renderDelta(kpis.revenueDeltaPct)}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {TIMEFRAME_LABELS[timeframe]} · Net margin{' '}
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {kpis.netMarginPct.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:border-b lg:border-b-0 sm:border-l lg:border-l-0 border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Total Orders
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                      {kpis.totalOrders}
                    </span>
                    {renderDelta(kpis.ordersDeltaPct)}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    vs prior {TIMEFRAME_DAYS[timeframe]}d window
                  </div>
                </div>

                <div className="p-5">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Average Order Value
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                      {formatCurrency(kpis.avgOrderValue)}
                    </span>
                    {renderDelta(kpis.aovDeltaPct)}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    Excludes refunded orders
                  </div>
                </div>

                <div className="p-5 sm:border-l lg:border-l-0 border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Fulfillment Rate
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
                      {kpis.fulfillmentRate.toFixed(1)}%
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {kpis.avgFulfillmentHours.toFixed(1)}h avg
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    Refund rate{' '}
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {kpis.refundRate.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Overview Body */}
            {activeNav === 'overview' && (
              <>
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                  <div className="xl:col-span-2">
                    <RevenueOrdersChart
                      data={timeSeries}
                      timeframeLabel={TIMEFRAME_LABELS[timeframe]}
                    />
                  </div>
                  <div>
                    <FulfillmentFunnelCard
                      items={statusBreakdown}
                      onSelectStatus={handleSelectFunnelStatus}
                    />
                  </div>
                </div>

                <ChannelCategoryGrid
                  channels={channelBreakdown}
                  categories={categoryBreakdown}
                />

                <OrdersTable
                  orders={windowedOrders}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  channelFilter={channelFilter}
                  onChannelFilterChange={setChannelFilter}
                  searchQuery={searchQuery}
                  onSearchQueryChange={setSearchQuery}
                  onSelectOrder={(order) => setSelectedOrderId(order.id)}
                  selectedOrderId={selectedOrderId ?? undefined}
                  compact
                  onOpenNewOrder={() => setIsNewOrderOpen(true)}
                />
              </>
            )}

            {/* Orders Ledger View */}
            {activeNav === 'orders' && (
              <OrdersTable
                orders={orders}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                channelFilter={channelFilter}
                onChannelFilterChange={setChannelFilter}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                onSelectOrder={(order) => setSelectedOrderId(order.id)}
                selectedOrderId={selectedOrderId ?? undefined}
                onOpenNewOrder={() => setIsNewOrderOpen(true)}
              />
            )}

            {/* Analytics View */}
            {activeNav === 'analytics' && (
              <>
                <RevenueOrdersChart
                  data={timeSeries}
                  timeframeLabel={TIMEFRAME_LABELS[timeframe]}
                />
                <ChannelCategoryGrid
                  channels={channelBreakdown}
                  categories={categoryBreakdown}
                />
                <AnalyticsDeepDive orders={orders} timeframe={timeframe} />
              </>
            )}

            {/* Products View */}
            {activeNav === 'products' && (
              <ProductsView products={products} orders={orders} timeframe={timeframe} />
            )}

            {/* Customers View */}
            {activeNav === 'customers' && (
              <CustomersView
                orders={orders}
                onInspectCustomerOrders={handleInspectCustomerOrders}
              />
            )}
          </main>
        </div>
      </div>

      {/* Interactive Order Detail Drawer */}
      <OrderDetailDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        onUpdateStatus={handleUpdateOrderStatus}
      />

      {/* Create Order Modal */}
      <NewOrderModal
        isOpen={isNewOrderOpen}
        products={products}
        nextOrderNum={nextOrderNum}
        onClose={() => setIsNewOrderOpen(false)}
        onCreateOrder={handleCreateOrder}
      />
    </div>
  );
}
