export type TimeframeKey = '7d' | '30d' | '90d' | '12m';

export type OrderStatus = 'Delivered' | 'Shipped' | 'Processing' | 'Pending' | 'Refunded';

export type SalesChannel = 'Direct Web' | 'Mobile App' | 'Wholesale' | 'Marketplace';

export type ProductCategory = 'Lighting' | 'Audio' | 'Workspace' | 'Tableware';

export type NavSection = 'overview' | 'orders' | 'analytics' | 'products' | 'customers';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  cost: number;
  stock: number;
  reorderPoint: number;
  imageUrl?: string;
  svgVariant: 'lamp' | 'speaker' | 'folio' | 'carafe' | 'tray' | 'stand';
  rating: number;
  description: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  category: ProductCategory;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
  svgVariant: Product['svgVariant'];
}

export interface OrderTimelineEvent {
  label: string;
  timestamp: string;
  completed: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string; // ISO date string
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerRegion: string;
  shippingCity: string;
  channel: SalesChannel;
  status: OrderStatus;
  paymentMethod: string;
  subtotal: number;
  shippingCost: number;
  tax: number;
  total: number;
  fulfillmentHours: number | null;
  items: OrderItem[];
  notes?: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  region: string;
  city: string;
  segment: 'Enterprise' | 'Repeat Buyer' | 'New Buyer';
  orderCount: number;
  lifetimeValue: number;
  avgOrderValue: number;
  lastOrderDate: string;
  preferredChannel: SalesChannel;
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  revenue: number;
  orders: number;
  avgOrderValue: number;
  refunds: number;
}
