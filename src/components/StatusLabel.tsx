import React from 'react';
import { CheckCircle2, Clock, PackageCheck, RotateCcw, Truck } from 'lucide-react';
import { OrderStatus } from '../types/commerce';

interface StatusLabelProps {
  status: OrderStatus;
}

const STATUS_META: Record<
  OrderStatus,
  { colorClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Delivered: {
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    icon: CheckCircle2,
  },
  Shipped: {
    colorClass: 'text-blue-700 dark:text-blue-400',
    icon: Truck,
  },
  Processing: {
    colorClass: 'text-amber-700 dark:text-amber-400',
    icon: PackageCheck,
  },
  Pending: {
    colorClass: 'text-slate-600 dark:text-slate-400',
    icon: Clock,
  },
  Refunded: {
    colorClass: 'text-rose-700 dark:text-rose-400',
    icon: RotateCcw,
  },
};

export const StatusLabel: React.FC<StatusLabelProps> = ({ status }) => {
  const { colorClass, icon: Icon } = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};
