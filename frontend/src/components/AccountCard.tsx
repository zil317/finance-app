'use client';

import { Account } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Icons } from './Icons';

interface AccountCardProps {
  account: Account;
}

export function AccountCard({ account }: AccountCardProps) {
  const getAccountTypeIcon = () => {
    switch (account.type) {
      case 'credit':
        return Icons.creditCard;
      case 'depository':
        return Icons.building;
      case 'loan':
        return Icons.fileText;
      default:
        return Icons.wallet;
    }
  };

  const AccountIcon = getAccountTypeIcon();
  const isCredit = account.type === 'credit';

  return (
    <div className="glass-card p-6 hover:border-primary-500/30 transition-all duration-300 group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center group-hover:from-primary-500/30 group-hover:to-primary-600/30 transition-all">
            <AccountIcon className="w-6 h-6 text-primary-400" />
          </div>
          <div>
            <p className="font-medium text-[var(--foreground)]">
              {account.name || account.official_name || 'Account'}
            </p>
            <p className="text-sm text-[var(--muted)]">
              {account.institution_name || 'Connected Bank'}
            </p>
          </div>
        </div>
        <span className="text-xs px-2 py-1 rounded-full bg-[var(--card-hover)] text-[var(--muted)] capitalize">
          {account.subtype || account.type}
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-[var(--muted)] uppercase tracking-wider mb-1">
              {isCredit ? 'Current Balance' : 'Available'}
            </p>
            <p className="text-2xl font-bold font-mono text-[var(--foreground)]">
              {formatCurrency(isCredit ? account.current_balance : (account.available_balance || account.current_balance))}
            </p>
          </div>
          {!isCredit && account.current_balance !== account.available_balance && (
            <div className="text-right">
              <p className="text-xs text-[var(--muted)]">Current</p>
              <p className="text-sm font-mono text-[var(--muted)]">
                {formatCurrency(account.current_balance)}
              </p>
            </div>
          )}
        </div>

        {account.last_synced_at && (
          <div className="flex items-center gap-1 text-xs text-[var(--muted)]">
            <Icons.refresh className="w-3 h-3" />
            <span>
              Last synced: {new Date(account.last_synced_at).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

