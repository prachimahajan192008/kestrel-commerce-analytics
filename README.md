# Kestrel Commerce — Interactive E-Commerce Order Analytics Dashboard

An interactive e-commerce operations and order analytics dashboard built with React, TypeScript, Vite, and Tailwind CSS. Designed for real-time revenue tracking, order lifecycle management, fulfillment SLA inspection, and customer lifetime value analysis.

## Features

- **Executive Overview & Dynamic Timeframes (`7D`, `30D`, `90D`, `12M`)**: Live recalculation of Gross Revenue, Total Orders, Average Order Value, Fulfillment Rate, Net Margin, and period-over-period comparisons.
- **Interactive SVG Revenue & Order Trajectory**: Switch between Revenue, Order Volume, and Average Order Value with hover crosshairs and interval tooltips.
- **Fulfillment & Channel Analytics**: Clickable fulfillment status distribution (`Pending`, `Processing`, `Shipped`, `Delivered`, `Refunded`), sales channel attribution (`Direct Web`, `Mobile App`, `Wholesale`, `Marketplace`), category performance, dispatch SLA latency histograms, and repeat-buyer retention cohorts.
- **Order Ledger & Slide-Over Inspection**: Search by order number, customer name, email, city, or SKU; filter by status and channel; sort by date, unit count, or order total; inspect line items and transition order statuses with instant dashboard updates.
- **Record New Orders & CSV Export**: Create new multi-line orders that immediately update KPIs, analytics charts, and SKU inventory, or export filtered orders to CSV.
- **Catalog & Customer Views**: Monitor SKU margins and low-stock thresholds, and drill down from customer lifetime value (LTV) accounts directly into their order history.
- **Light & Dark Workspace**: Full dual-theme support with accessible contrast and tabular numeric alignment.

## Tech Stack

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
npm install
```

### Development

Start the development server on port `3000`:

```bash
npm run dev
```

### Type Checking & Production Build

```bash
npm run lint
npm run build
```

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
└── src/
    ├── App.tsx                                 # Application shell, navigation, KPI strip, state orchestration
    ├── index.css                               # Tailwind v4 setup, theme variant, typography rules
    ├── types/
    │   └── commerce.ts                         # Domain TypeScript interfaces
    ├── data/
    │   └── commerceData.ts                     # Seeded catalog, customers, and 365-day order dataset
    ├── utils/
    │   └── analytics.ts                        # Time-window filtering, KPI deltas, series bucketing, CSV export
    └── components/
        ├── AnalyticsDeepDive.tsx               # SLA latency histogram, buyer retention, regional table
        ├── ChannelCategoryPanels.tsx           # Fulfillment distribution funnel & channel/category bars
        ├── NewOrderModal.tsx                   # Interactive modal to record live orders
        ├── OrderDetailDrawer.tsx               # Slide-over order inspection & status transitions
        ├── OrdersTable.tsx                     # Searchable, filterable, sortable order ledger
        ├── ProductThumbnail.tsx                # Studio imagery with geometric SVG fallbacks
        ├── ProductsAndCustomersViews.tsx       # Inventory velocity & customer LTV directory
        ├── RevenueOrdersChart.tsx              # Interactive SVG area/line chart with tooltips
        └── StatusLabel.tsx                     # Accessible unboxed order status indicators
```
