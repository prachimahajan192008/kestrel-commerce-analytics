import React, { useMemo, useState } from 'react';
import { TimeSeriesPoint } from '../types/commerce';
import { formatCurrency } from '../utils/analytics';

type ChartMetric = 'revenue' | 'orders' | 'avgOrderValue';

interface RevenueOrdersChartProps {
  data: TimeSeriesPoint[];
  timeframeLabel: string;
}

export const RevenueOrdersChart: React.FC<RevenueOrdersChartProps> = ({ data, timeframeLabel }) => {
  const [metric, setMetric] = useState<ChartMetric>('revenue');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const { maxVal, yTicks, points, areaPath, linePath } = useMemo(() => {
    const values = data.map((d) => d[metric]);
    const rawMax = Math.max(...values, 1);
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const niceMax = Math.ceil(rawMax / magnitude) * magnitude || 10;

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      ratio,
      value: niceMax * ratio,
      y: padTop + innerH * (1 - ratio),
    }));

    const pts = data.map((d, i) => {
      const x =
        data.length === 1
          ? padLeft + innerW / 2
          : padLeft + (i / (data.length - 1)) * innerW;
      const y = padTop + innerH * (1 - d[metric] / niceMax);
      return { x, y, item: d, index: i };
    });

    const line = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
        : '';

    return { maxVal: niceMax, yTicks: ticks, points: pts, areaPath: area, linePath: line };
  }, [data, metric, innerH, innerW]);

  const formatYLabel = (val: number) => {
    if (metric === 'orders') return Math.round(val).toString();
    if (val >= 1000) return `$${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
    return `$${Math.round(val)}`;
  };

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  const summaryTotal = useMemo(() => {
    if (metric === 'revenue') return formatCurrency(data.reduce((s, d) => s + d.revenue, 0));
    if (metric === 'orders') return `${data.reduce((s, d) => s + d.orders, 0)} orders`;
    const nonZero = data.filter((d) => d.avgOrderValue > 0);
    const avg = nonZero.length
      ? nonZero.reduce((s, d) => s + d.avgOrderValue, 0) / nonZero.length
      : 0;
    return formatCurrency(avg);
  }, [data, metric]);

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Order Revenue & Volume Trajectory
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span>{timeframeLabel}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {metric === 'avgOrderValue' ? `Period mean ${summaryTotal}` : `Total ${summaryTotal}`}
            </span>
          </p>
        </div>

        <div
          className="flex items-center gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-800"
          role="tablist"
          aria-label="Chart metric selector"
        >
          {(
            [
              { id: 'revenue', label: 'Revenue' },
              { id: 'orders', label: 'Orders' },
              { id: 'avgOrderValue', label: 'Avg Order' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={metric === tab.id}
              onClick={() => setMetric(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                metric === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          role="img"
          aria-label="Revenue and order volume interactive chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="kestrelAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines */}
          {yTicks.map((tick) => (
            <g key={tick.ratio}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={tick.y}
                y2={tick.y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
                strokeDasharray={tick.ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px] tabular-nums"
              >
                {formatYLabel(tick.value)}
              </text>
            </g>
          ))}

          {/* Area & Line */}
          {areaPath && <path d={areaPath} fill="url(#kestrelAreaGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Active Crosshair */}
          {activePoint && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={padTop}
              y2={padTop + innerH}
              className="stroke-slate-400 dark:stroke-slate-600"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Data Points & X-axis labels */}
          {points.map((pt, i) => {
            const showLabel =
              points.length <= 8 || i % Math.ceil(points.length / 7) === 0 || i === points.length - 1;
            const isActive = hoveredIdx === i;
            return (
              <g key={pt.item.key}>
                {showLabel && (
                  <text
                    x={pt.x}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[11px]"
                  >
                    {pt.item.label}
                  </text>
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5 : 3}
                  className={
                    isActive
                      ? 'fill-blue-600 stroke-white dark:stroke-slate-900'
                      : 'fill-white stroke-blue-600 dark:fill-slate-900'
                  }
                  strokeWidth={isActive ? 2 : 1.75}
                />

                {/* Invisible wide hit-target column for smooth hover */}
                <rect
                  x={pt.x - innerW / Math.max(points.length * 2, 1)}
                  y={padTop}
                  width={innerW / Math.max(points.length, 1)}
                  height={innerH + 20}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIdx(i)}
                />
              </g>
            );
          })}
        </svg>

        {/* Interactive Tooltip */}
        {activePoint && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-md border border-slate-200 bg-white px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-800"
            style={{
              left:
                activePoint.index > points.length * 0.65
                  ? 'auto'
                  : `${Math.min(Math.max((activePoint.x / width) * 100, 10), 75)}%`,
              right:
                activePoint.index > points.length * 0.65
                  ? `${Math.max(100 - (activePoint.x / width) * 100, 4)}%`
                  : 'auto',
            }}
          >
            <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
              {activePoint.item.label}
            </div>
            <div className="mt-1 space-y-0.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between gap-4">
                <span className="font-sans text-slate-500 dark:text-slate-400">Revenue</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatCurrency(activePoint.item.revenue)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-sans text-slate-500 dark:text-slate-400">Orders</span>
                <span>{activePoint.item.orders}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-sans text-slate-500 dark:text-slate-400">Avg Order</span>
                <span>{formatCurrency(activePoint.item.avgOrderValue)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Peak & baseline footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>
          Peak interval:{' '}
          <strong className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
            {formatYLabel(Math.max(...data.map((d) => d[metric]), 0))}
          </strong>
        </span>
        <span className="font-mono tabular-nums">Scale ceiling: {formatYLabel(maxVal)}</span>
      </div>
    </section>
  );
};
