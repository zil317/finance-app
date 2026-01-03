'use client';

import { useEffect, useState, useCallback } from 'react';
import { getToken } from '@/lib/auth';
import { getSpendingByCategory, getTransactions, SpendingByCategory } from '@/lib/api';
import { formatCurrency, getLastNDays } from '@/lib/utils';
import { Icons, getCategoryIcon } from '@/components/Icons';
import { SpendingChart } from '@/components/SpendingChart';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [spending, setSpending] = useState<SpendingByCategory[]>([]);
  const [dailySpending, setDailySpending] = useState<{ date: string; amount: number }[]>([]);
  const [timeRange, setTimeRange] = useState('30');

  const fetchData = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    setLoading(true);
    try {
      const { startDate, endDate } = getLastNDays(parseInt(timeRange));

      const [spendingRes, transactionsRes] = await Promise.all([
        getSpendingByCategory(token, startDate, endDate),
        getTransactions(token, { start_date: startDate, end_date: endDate, limit: 500 }),
      ]);

      setSpending(spendingRes.spending);

      // Calculate daily spending
      const dailyMap: Record<string, number> = {};
      transactionsRes.transactions.forEach((tx) => {
        if (tx.amount > 0) {
          const date = tx.date;
          dailyMap[date] = (dailyMap[date] || 0) + tx.amount;
        }
      });

      // Fill in missing dates
      const days = parseInt(timeRange);
      const daily: { date: string; amount: number }[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        daily.push({
          date: dateStr,
          amount: dailyMap[dateStr] || 0,
        });
      }
      setDailySpending(daily);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalSpending = spending.reduce((sum, item) => sum + item.total_amount, 0);
  const avgDaily = totalSpending / parseInt(timeRange);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex items-center gap-3 text-[var(--muted)]">
          <Icons.loader className="w-6 h-6 animate-spin text-primary-500" />
          <span>Loading analytics...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--foreground)] mb-1">Analytics</h1>
          <p className="text-[var(--muted)]">Understand your spending patterns</p>
        </div>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="input-field w-auto"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="60">Last 60 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-6 animate-fade-in">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
              <Icons.arrowUpRight className="w-5 h-5 text-red-400" />
            </div>
            <span className="text-sm text-[var(--muted)]">Total Spending</span>
          </div>
          <p className="text-3xl font-bold font-mono text-[var(--foreground)]">
            {formatCurrency(totalSpending)}
          </p>
        </div>

        <div className="glass-card p-6 animate-fade-in stagger-1">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Icons.calendar className="w-5 h-5 text-blue-400" />
            </div>
            <span className="text-sm text-[var(--muted)]">Daily Average</span>
          </div>
          <p className="text-3xl font-bold font-mono text-[var(--foreground)]">
            {formatCurrency(avgDaily)}
          </p>
        </div>

        <div className="glass-card p-6 animate-fade-in stagger-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
              <Icons.analytics className="w-5 h-5 text-primary-400" />
            </div>
            <span className="text-sm text-[var(--muted)]">Categories</span>
          </div>
          <p className="text-3xl font-bold font-mono text-[var(--foreground)]">
            {spending.length}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending by Category */}
        <div className="glass-card p-6 animate-fade-in stagger-3">
          <h2 className="text-lg font-semibold text-[var(--foreground)] mb-6 flex items-center gap-2">
            <Icons.analytics className="w-5 h-5 text-primary-400" />
            Spending by Category
          </h2>
          <SpendingChart data={spending} />
        </div>

        {/* Daily Spending Trend */}
        <div className="glass-card p-6 animate-fade-in stagger-4">
          <h2 className="text-lg font-semibold text-[var(--foreground)] mb-6 flex items-center gap-2">
            <Icons.trendingUp className="w-5 h-5 text-primary-400" />
            Daily Spending Trend
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySpending}>
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#4a6358', fontSize: 12 }}
                  axisLine={{ stroke: '#1e3a2a' }}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                  interval={Math.floor(dailySpending.length / 6)}
                />
                <YAxis
                  tick={{ fill: '#4a6358', fontSize: 12 }}
                  axisLine={{ stroke: '#1e3a2a' }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121a16',
                    border: '1px solid #1e3a2a',
                    borderRadius: '12px',
                    color: '#e8f5e9',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'Spent']}
                  labelFormatter={(label) => new Date(label).toLocaleDateString()}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 6, fill: '#22c55e' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="glass-card p-6 animate-fade-in stagger-5">
        <h2 className="text-lg font-semibold text-[var(--foreground)] mb-6 flex items-center gap-2">
          <Icons.receipt className="w-5 h-5 text-primary-400" />
          Category Breakdown
        </h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={spending} layout="vertical">
              <XAxis
                type="number"
                tick={{ fill: '#4a6358', fontSize: 12 }}
                axisLine={{ stroke: '#1e3a2a' }}
                tickFormatter={(value) => `$${value}`}
              />
              <YAxis
                type="category"
                dataKey="category.name"
                tick={{ fill: '#e8f5e9', fontSize: 12 }}
                axisLine={{ stroke: '#1e3a2a' }}
                width={120}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#121a16',
                  border: '1px solid #1e3a2a',
                  borderRadius: '12px',
                  color: '#e8f5e9',
                }}
                formatter={(value: number, name: string, props: any) => [
                  formatCurrency(value),
                  `${props.payload.transaction_count} transactions`,
                ]}
              />
              <Bar
                dataKey="total_amount"
                fill="#22c55e"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

