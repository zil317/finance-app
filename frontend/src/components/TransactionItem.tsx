'use client';

import { Transaction } from '@/lib/api';
import { formatCurrency, formatDateShort, getRelativeTime } from '@/lib/utils';
import { getCategoryIcon, Icons } from './Icons';

interface TransactionItemProps {
  transaction: Transaction;
  showAccount?: boolean;
}

export function TransactionItem({ transaction, showAccount }: TransactionItemProps) {
  const isExpense = transaction.amount > 0;
  const CategoryIcon = transaction.category 
    ? getCategoryIcon(transaction.category.icon)
    : Icons.receipt;

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl hover:bg-[var(--card-hover)] transition-colors group">
      {/* Category Icon */}
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{
          backgroundColor: transaction.category 
            ? `${transaction.category.color}15`
            : 'rgba(148, 163, 184, 0.1)',
        }}
      >
        <CategoryIcon
          className="w-5 h-5"
          style={{ color: transaction.category?.color || '#94a3b8' }}
        />
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium text-[var(--foreground)] truncate">
            {transaction.merchant_name || transaction.name}
          </p>
          {transaction.is_recurring && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-primary-500/10 text-primary-400 border border-primary-500/20">
              <Icons.recurring className="w-3 h-3" />
              {transaction.recurring_frequency || 'Recurring'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <span>{transaction.category?.name || 'Uncategorized'}</span>
          <span>•</span>
          <span>{getRelativeTime(transaction.date)}</span>
          {transaction.location_city && (
            <>
              <span>•</span>
              <span>{transaction.location_city}</span>
            </>
          )}
        </div>
      </div>

      {/* Amount */}
      <div className="text-right">
        <p className={`font-mono font-semibold ${isExpense ? 'amount-positive' : 'amount-negative'}`}>
          {isExpense ? '-' : '+'}
          {formatCurrency(transaction.amount)}
        </p>
        <p className="text-xs text-[var(--muted)]">
          {formatDateShort(transaction.date)}
        </p>
      </div>
    </div>
  );
}

