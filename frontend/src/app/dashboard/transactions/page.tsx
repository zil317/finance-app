'use client';

import { useEffect, useState, useCallback } from 'react';
import { getToken } from '@/lib/auth';
import { getTransactions, getCategories, Transaction, Category } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Icons } from '@/components/Icons';
import { TransactionItem } from '@/components/TransactionItem';

export default function TransactionsPage() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<(Category & { slug: string })[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalSpending, setTotalSpending] = useState(0);
  const [totalIncome, setTotalIncome] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [showRecurringOnly, setShowRecurringOnly] = useState(false);
  const [dateRange, setDateRange] = useState('30');

  const fetchData = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    setLoading(true);
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(dateRange));

      const [transactionsRes, categoriesRes] = await Promise.all([
        getTransactions(token, {
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
          category_id: selectedCategory || undefined,
          is_recurring: showRecurringOnly ? true : undefined,
          search: search || undefined,
          limit: 100,
        }),
        getCategories(token),
      ]);

      setTransactions(transactionsRes.transactions);
      setTotalCount(transactionsRes.total_count);
      setTotalSpending(transactionsRes.total_spending);
      setTotalIncome(transactionsRes.total_income);
      setCategories(categoriesRes.categories);
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, showRecurringOnly, dateRange]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchData();
    }, 300);

    return () => clearTimeout(debounce);
  }, [fetchData]);

  // Group transactions by date
  const transactionsByDate = transactions.reduce((acc, tx) => {
    const date = tx.date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(tx);
    return acc;
  }, {} as Record<string, Transaction[]>);

  const sortedDates = Object.keys(transactionsByDate).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[var(--foreground)] mb-1">Transactions</h1>
        <p className="text-[var(--muted)]">
          {totalCount} transaction{totalCount !== 1 ? 's' : ''} found
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
            <Icons.arrowUpRight className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <p className="text-xs text-[var(--muted)]">Spending</p>
            <p className="text-lg font-bold font-mono text-[var(--foreground)]">
              {formatCurrency(totalSpending)}
            </p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
            <Icons.arrowDownLeft className="w-5 h-5 text-primary-400" />
          </div>
          <div>
            <p className="text-xs text-[var(--muted)]">Income</p>
            <p className="text-lg font-bold font-mono text-[var(--foreground)]">
              {formatCurrency(totalIncome)}
            </p>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
            <Icons.trendingUp className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <p className="text-xs text-[var(--muted)]">Net</p>
            <p className={`text-lg font-bold font-mono ${totalIncome - totalSpending >= 0 ? 'text-primary-400' : 'text-red-400'}`}>
              {totalIncome - totalSpending >= 0 ? '+' : ''}{formatCurrency(totalIncome - totalSpending)}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Icons.search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transactions..."
                className="input-field pl-10"
              />
            </div>
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory || ''}
            onChange={(e) => setSelectedCategory(e.target.value ? parseInt(e.target.value) : null)}
            className="input-field w-auto min-w-[150px]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Date Range */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input-field w-auto min-w-[150px]"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="60">Last 60 days</option>
            <option value="90">Last 90 days</option>
          </select>

          {/* Recurring Toggle */}
          <button
            onClick={() => setShowRecurringOnly(!showRecurringOnly)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${
              showRecurringOnly
                ? 'bg-primary-500/20 border-primary-500/50 text-primary-400'
                : 'border-[var(--border)] text-[var(--muted)] hover:bg-[var(--card-hover)]'
            }`}
          >
            <Icons.recurring className="w-4 h-4" />
            Recurring
          </button>
        </div>
      </div>

      {/* Transactions List */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Icons.loader className="w-6 h-6 animate-spin text-primary-500" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16">
            <Icons.transactions className="w-12 h-12 text-[var(--muted)] mx-auto mb-4" />
            <p className="text-[var(--muted)]">No transactions found</p>
          </div>
        ) : (
          <div>
            {sortedDates.map((date, index) => (
              <div key={date} className="animate-fade-in" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="px-4 py-2 bg-[var(--card)] border-b border-[var(--border)] sticky top-0">
                  <p className="text-sm font-medium text-[var(--muted)]">
                    {new Date(date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <div className="divide-y divide-[var(--border)]/50">
                  {transactionsByDate[date].map((tx) => (
                    <TransactionItem key={tx.id} transaction={tx} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

