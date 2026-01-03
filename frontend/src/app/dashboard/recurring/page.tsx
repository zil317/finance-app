'use client';

import { useEffect, useState, useCallback } from 'react';
import { getToken } from '@/lib/auth';
import { getRecurringTransactions, Transaction } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Icons, getCategoryIcon } from '@/components/Icons';

export default function RecurringPage() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalMonthly, setTotalMonthly] = useState(0);

  const fetchData = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    try {
      const data = await getRecurringTransactions(token);
      setTransactions(data.transactions);
      
      // Calculate total monthly cost
      let monthly = 0;
      data.transactions.forEach((tx) => {
        if (tx.amount > 0) {
          switch (tx.recurring_frequency) {
            case 'weekly':
              monthly += tx.amount * 4.33;
              break;
            case 'biweekly':
              monthly += tx.amount * 2.17;
              break;
            case 'monthly':
              monthly += tx.amount;
              break;
            case 'quarterly':
              monthly += tx.amount / 3;
              break;
            case 'yearly':
              monthly += tx.amount / 12;
              break;
            default:
              monthly += tx.amount;
          }
        }
      });
      setTotalMonthly(monthly);
    } catch (error) {
      console.error('Failed to fetch recurring transactions:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Group by frequency
  const byFrequency = transactions.reduce((acc, tx) => {
    const freq = tx.recurring_frequency || 'other';
    if (!acc[freq]) acc[freq] = [];
    acc[freq].push(tx);
    return acc;
  }, {} as Record<string, Transaction[]>);

  const frequencyOrder = ['weekly', 'biweekly', 'monthly', 'quarterly', 'yearly', 'other'];
  const frequencyLabels: Record<string, string> = {
    weekly: 'Weekly',
    biweekly: 'Every 2 Weeks',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    yearly: 'Yearly',
    other: 'Other',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex items-center gap-3 text-[var(--muted)]">
          <Icons.loader className="w-6 h-6 animate-spin text-primary-500" />
          <span>Loading recurring expenses...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[var(--foreground)] mb-1">Recurring Expenses</h1>
        <p className="text-[var(--muted)]">
          Track your subscriptions and recurring payments
        </p>
      </div>

      {/* Summary Card */}
      <div className="glass-card p-8 animate-fade-in">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-500/20 to-accent-600/20 flex items-center justify-center">
            <Icons.recurring className="w-10 h-10 text-accent-400" />
          </div>
          <div>
            <p className="text-sm text-[var(--muted)] uppercase tracking-wider mb-1">
              Estimated Monthly Cost
            </p>
            <p className="text-4xl font-bold font-mono text-[var(--foreground)]">
              {formatCurrency(totalMonthly)}
            </p>
            <p className="text-sm text-[var(--muted)] mt-1">
              {transactions.length} recurring expense{transactions.length !== 1 ? 's' : ''} detected
            </p>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {transactions.length === 0 && (
        <div className="glass-card p-12 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-500/20 to-accent-600/20 mb-6">
            <Icons.recurring className="w-10 h-10 text-accent-400" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--foreground)] mb-2">
            No Recurring Expenses Found
          </h2>
          <p className="text-[var(--muted)] max-w-md mx-auto">
            We automatically detect recurring transactions after syncing your bank accounts.
            Recurring patterns are identified when the same merchant charges similar amounts regularly.
          </p>
        </div>
      )}

      {/* Grouped by Frequency */}
      {frequencyOrder.map((freq) => {
        const items = byFrequency[freq];
        if (!items || items.length === 0) return null;

        return (
          <div key={freq} className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-3">
              <Icons.calendar className="w-5 h-5 text-[var(--muted)]" />
              <h2 className="text-lg font-semibold text-[var(--foreground)]">
                {frequencyLabels[freq]}
              </h2>
              <span className="text-sm text-[var(--muted)]">
                ({items.length} expense{items.length !== 1 ? 's' : ''})
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((tx) => {
                const CategoryIcon = tx.category
                  ? getCategoryIcon(tx.category.icon)
                  : Icons.receipt;

                return (
                  <div
                    key={tx.id}
                    className="glass-card p-4 hover:border-primary-500/30 transition-all group"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: tx.category
                            ? `${tx.category.color}15`
                            : 'rgba(148, 163, 184, 0.1)',
                        }}
                      >
                        <CategoryIcon
                          className="w-6 h-6"
                          style={{ color: tx.category?.color || '#94a3b8' }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[var(--foreground)] truncate">
                          {tx.merchant_name || tx.name}
                        </p>
                        <p className="text-sm text-[var(--muted)]">
                          {tx.category?.name || 'Uncategorized'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-semibold text-[var(--foreground)]">
                          {formatCurrency(tx.amount)}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          /{freq === 'biweekly' ? '2wks' : freq.replace('ly', '')}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

