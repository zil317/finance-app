'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { SpendingByCategory } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { getCategoryIcon } from './Icons';

interface SpendingChartProps {
  data: SpendingByCategory[];
}

export function SpendingChart({ data }: SpendingChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--muted)]">
        No spending data available
      </div>
    );
  }

  const chartData = data.map((item) => ({
    name: item.category.name,
    value: item.total_amount,
    color: item.category.color,
    percentage: item.percentage,
    count: item.transaction_count,
    icon: item.category.icon,
  }));

  const totalSpending = data.reduce((sum, item) => sum + item.total_amount, 0);

  return (
    <div className="flex flex-col lg:flex-row items-center gap-8">
      {/* Pie Chart */}
      <div className="relative w-64 h-64 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={70}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
              strokeWidth={0}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="glass-card px-3 py-2 text-sm">
                      <p className="font-medium">{data.name}</p>
                      <p className="text-[var(--muted)]">{formatCurrency(data.value)}</p>
                      <p className="text-[var(--muted)]">{data.percentage}%</p>
                    </div>
                  );
                }
                return null;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-xs text-[var(--muted)] uppercase tracking-wider">Total</p>
          <p className="text-2xl font-bold text-[var(--foreground)] font-mono">
            {formatCurrency(totalSpending)}
          </p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 w-full">
        <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
          {chartData.map((item, index) => {
            const Icon = getCategoryIcon(item.icon);
            return (
              <div
                key={index}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-[var(--card-hover)] transition-colors"
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${item.color}20` }}
                >
                  <Icon className="w-4 h-4" style={{ color: item.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-[var(--foreground)] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {item.count} transactions
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-medium text-[var(--foreground)]">
                    {formatCurrency(item.value)}
                  </p>
                  <p className="text-xs text-[var(--muted)]">{item.percentage}%</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

