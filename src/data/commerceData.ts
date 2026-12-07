import { Order, OrderItem, OrderStatus, Product, SalesChannel } from '../types/commerce';

export const OPS_AVATAR_PATH = '/src/assets/images/avatar_ops_director_1796672993397.jpg';

export const REFERENCE_NOW = new Date('2026-12-07T11:45:00Z');

export const PRODUCTS: Product[] = [
  {
    id: 'prod-01',
    sku: 'KST-LMP-01',
    name: 'Cantilever Task Lamp',
    category: 'Lighting',
    price: 285,
    cost: 112,
    stock: 48,
    reorderPoint: 20,
    imageUrl: '/src/assets/images/product_desk_lamp_1796672993969.jpg',
    svgVariant: 'lamp',
    rating: 4.9,
    description: 'Matte anodized charcoal aluminum arm with solid brushed brass precision joints and warm 3000K high-CRI optics.',
  },
  {
    id: 'prod-02',
    sku: 'KST-AUD-02',
    name: 'Arc Reference Monitor',
    category: 'Audio',
    price: 420,
    cost: 175,
    stock: 31,
    reorderPoint: 15,
    imageUrl: '/src/assets/images/product_studio_speaker_1796672994259.jpg',
    svgVariant: 'speaker',
    rating: 4.8,
    description: 'Compact machined aluminum desktop monitor featuring woven acoustic wool grille and tactile rotary attenuator.',
  },
  {
    id: 'prod-03',
    sku: 'KST-WKS-03',
    name: 'Bridle Leather Folio',
    category: 'Workspace',
    price: 195,
    cost: 68,
    stock: 74,
    reorderPoint: 25,
    imageUrl: '/src/assets/images/product_leather_folio_1796672994001.jpg',
    svgVariant: 'folio',
    rating: 4.9,
    description: 'Vegetable-tanned cognac full-grain leather sleeve paired with brass YKK Excella hardware and A5 notebook sheath.',
  },
  {
    id: 'prod-04',
    sku: 'KST-TBL-04',
    name: 'Basalt Pour-Over Set',
    category: 'Tableware',
    price: 145,
    cost: 52,
    stock: 14,
    reorderPoint: 20,
    imageUrl: '/src/assets/images/product_ceramic_carafe_1796672993469.jpg',
    svgVariant: 'carafe',
    rating: 4.7,
    description: 'Wheel-thrown matte slate stoneware dripper, 600ml server carafe, and tasting vessel fired in small batches.',
  },
  {
    id: 'prod-05',
    sku: 'KST-WKS-05',
    name: 'Milled Valet Tray',
    category: 'Workspace',
    price: 98,
    cost: 34,
    stock: 112,
    reorderPoint: 30,
    svgVariant: 'tray',
    rating: 4.6,
    description: 'CNC-machined dark slate aluminum desktop organizer lined with Merino wool felt for daily carry essentials.',
  },
  {
    id: 'prod-06',
    sku: 'KST-WKS-06',
    name: 'Vertical Laptop Dock',
    category: 'Workspace',
    price: 135,
    cost: 49,
    stock: 9,
    reorderPoint: 18,
    svgVariant: 'stand',
    rating: 4.8,
    description: 'Weighted cast-steel vertical workstation dock with cork contact surfaces to optimize compact studio desks.',
  },
];

interface CustomerSeed {
  id: string;
  name: string;
  email: string;
  region: string;
  city: string;
}

const CUSTOMERS: CustomerSeed[] = [
  { id: 'cust-01', name: 'Hannah Lindqvist', email: 'hannah@ateliernord.se', region: 'Europe', city: 'Stockholm' },
  { id: 'cust-02', name: 'Marcus Vance', email: 'm.vance@forma-arch.com', region: 'North America', city: 'Seattle' },
  { id: 'cust-03', name: 'Claire Beaumont', email: 'claire@maisonbeaumont.fr', region: 'Europe', city: 'Lyon' },
  { id: 'cust-04', name: 'Kenji Takahashi', email: 'ktakahashi@monolith.jp', region: 'Asia Pacific', city: 'Tokyo' },
  { id: 'cust-05', name: 'Elena Rostova', email: 'elena@vergecapital.co', region: 'North America', city: 'New York' },
  { id: 'cust-06', name: 'Daniel Okafor', email: 'd.okafor@harborstudio.uk', region: 'Europe', city: 'London' },
  { id: 'cust-07', name: 'Priya Nair', email: 'priya@craftline.in', region: 'Asia Pacific', city: 'Bengaluru' },
  { id: 'cust-08', name: 'Lucas Meyer', email: 'lmeyer@studio-k.ch', region: 'Europe', city: 'Zurich' },
  { id: 'cust-09', name: 'Sofia Alvarez', email: 'sofia@terrahotel.mx', region: 'North America', city: 'Mexico City' },
  { id: 'cust-10', name: 'Noah Sterling', email: 'noah@sterlingdesign.ca', region: 'North America', city: 'Vancouver' },
  { id: 'cust-11', name: 'Amina Al-Mansoor', email: 'amina@desertmodern.ae', region: 'Middle East', city: 'Dubai' },
  { id: 'cust-12', name: 'Oliver Grant', email: 'oliver@grantaudio.au', region: 'Asia Pacific', city: 'Melbourne' },
  { id: 'cust-13', name: 'Mina Park', email: 'mina@seoulobjects.kr', region: 'Asia Pacific', city: 'Seoul' },
  { id: 'cust-14', name: 'Benjamin Hayes', email: 'ben@hayespartners.us', region: 'North America', city: 'Austin' },
];

const CHANNELS: SalesChannel[] = ['Direct Web', 'Mobile App', 'Wholesale', 'Marketplace'];
const PAYMENT_METHODS = ['Visa •••• 4821', 'Amex •••• 9014', 'Apple Pay', 'ACH Wire', 'Mastercard •••• 3109'];

function seededRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function buildOrderItems(rand: () => number, isWholesale: boolean): OrderItem[] {
  const lineCount = isWholesale ? 2 + Math.floor(rand() * 2) : 1 + Math.floor(rand() * 2);
  const chosenIndices = new Set<number>();
  while (chosenIndices.size < lineCount) {
    chosenIndices.add(Math.floor(rand() * PRODUCTS.length));
  }
  return Array.from(chosenIndices).map((idx) => {
    const product = PRODUCTS[idx];
    const quantity = isWholesale ? 3 + Math.floor(rand() * 5) : 1 + (rand() > 0.78 ? 1 : 0);
    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      category: product.category,
      quantity,
      unitPrice: product.price,
      imageUrl: product.imageUrl,
      svgVariant: product.svgVariant,
    };
  });
}

function generateOrders(): Order[] {
  const rand = seededRandom(20261207);
  const orders: Order[] = [];

  // Distribute ~196 orders across 365 days with heavier density in recent 90 days
  const dayOffsets: number[] = [];
  for (let i = 0; i < 18; i++) dayOffsets.push(Math.floor(rand() * 7));
  for (let i = 0; i < 42; i++) dayOffsets.push(7 + Math.floor(rand() * 23));
  for (let i = 0; i < 56; i++) dayOffsets.push(30 + Math.floor(rand() * 60));
  for (let i = 0; i < 80; i++) dayOffsets.push(90 + Math.floor(rand() * 270));

  dayOffsets.sort((a, b) => a - b);

  dayOffsets.forEach((daysAgo, index) => {
    const createdDate = new Date(REFERENCE_NOW.getTime() - daysAgo * 86400000 - Math.floor(rand() * 43200000));
    const customer = CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)];

    const channelRoll = rand();
    const channel: SalesChannel =
      channelRoll < 0.48
        ? 'Direct Web'
        : channelRoll < 0.73
          ? 'Mobile App'
          : channelRoll < 0.87
            ? 'Wholesale'
            : 'Marketplace';

    const items = buildOrderItems(rand, channel === 'Wholesale');
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shippingCost = subtotal >= 250 || channel === 'Wholesale' ? 0 : 14;
    const tax = Math.round(subtotal * 0.0825 * 100) / 100;
    const total = Math.round((subtotal + shippingCost + tax) * 100) / 100;

    let status: OrderStatus;
    const statusRoll = rand();
    if (daysAgo <= 1) {
      status = statusRoll < 0.45 ? 'Pending' : statusRoll < 0.85 ? 'Processing' : 'Shipped';
    } else if (daysAgo <= 4) {
      status = statusRoll < 0.12 ? 'Pending' : statusRoll < 0.35 ? 'Processing' : statusRoll < 0.75 ? 'Shipped' : 'Delivered';
    } else if (daysAgo <= 10) {
      status = statusRoll < 0.08 ? 'Refunded' : statusRoll < 0.28 ? 'Shipped' : 'Delivered';
    } else {
      status = statusRoll < 0.055 ? 'Refunded' : 'Delivered';
    }

    const fulfillmentHours =
      status === 'Pending'
        ? null
        : status === 'Processing'
          ? Math.round((6 + rand() * 14) * 10) / 10
          : Math.round((14 + rand() * 34) * 10) / 10;

    const orderNum = 10840 - index;
    const paymentMethod =
      channel === 'Wholesale'
        ? 'ACH Wire'
        : PAYMENT_METHODS[Math.floor(rand() * PAYMENT_METHODS.length)];

    orders.push({
      id: `ord-${orderNum}`,
      orderNumber: `KST-${orderNum}`,
      createdAt: createdDate.toISOString(),
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerRegion: customer.region,
      shippingCity: customer.city,
      channel,
      status,
      paymentMethod,
      subtotal,
      shippingCost,
      tax,
      total,
      fulfillmentHours,
      items,
      notes:
        channel === 'Wholesale'
          ? 'Commercial studio allocation — palletized freight'
          : status === 'Refunded'
            ? 'Customer requested exchange for alternate finish'
            : undefined,
    });
  });

  return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export const INITIAL_ORDERS: Order[] = generateOrders();

export function getChannelList(): SalesChannel[] {
  return [...CHANNELS];
}

export function getCustomerDirectory(): CustomerSeed[] {
  return [...CUSTOMERS];
}
