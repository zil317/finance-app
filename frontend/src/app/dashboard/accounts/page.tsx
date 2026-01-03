'use client';

import { useEffect, useState, useCallback } from 'react';
import { getToken } from '@/lib/auth';
import { getAccounts, Account } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Icons } from '@/components/Icons';
import { AccountCard } from '@/components/AccountCard';
import { PlaidLinkButton } from '@/components/PlaidLink';

export default function AccountsPage() {
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [showLinkModal, setShowLinkModal] = useState(false);

  const fetchAccounts = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    try {
      const data = await getAccounts(token);
      setAccounts(data.accounts);
      setTotalBalance(data.total_balance);
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleLinkSuccess = () => {
    setShowLinkModal(false);
    fetchAccounts();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex items-center gap-3 text-[var(--muted)]">
          <Icons.loader className="w-6 h-6 animate-spin text-primary-500" />
          <span>Loading accounts...</span>
        </div>
      </div>
    );
  }

  // Group accounts by institution
  const accountsByInstitution = accounts.reduce((acc, account) => {
    const key = account.institution_name || 'Other';
    if (!acc[key]) acc[key] = [];
    acc[key].push(account);
    return acc;
  }, {} as Record<string, Account[]>);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--foreground)] mb-1">Accounts</h1>
          <p className="text-[var(--muted)]">
            {accounts.length} connected account{accounts.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => setShowLinkModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Icons.plus className="w-4 h-4" />
          Add Account
        </button>
      </div>

      {/* Total Balance Card */}
      <div className="glass-card p-8 animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center">
            <Icons.wallet className="w-8 h-8 text-primary-400" />
          </div>
          <div>
            <p className="text-sm text-[var(--muted)] uppercase tracking-wider mb-1">
              Total Balance
            </p>
            <p className="text-4xl font-bold font-mono text-[var(--foreground)]">
              {formatCurrency(totalBalance)}
            </p>
          </div>
        </div>
      </div>

      {/* Accounts by Institution */}
      {Object.entries(accountsByInstitution).map(([institution, instAccounts], index) => (
        <div key={institution} className="space-y-4 animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[var(--card)] flex items-center justify-center">
              <Icons.building className="w-4 h-4 text-[var(--muted)]" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--foreground)]">{institution}</h2>
            <span className="text-sm text-[var(--muted)]">
              {instAccounts.length} account{instAccounts.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {instAccounts.map((account) => (
              <AccountCard key={account.id} account={account} />
            ))}
          </div>
        </div>
      ))}

      {/* Empty State */}
      {accounts.length === 0 && (
        <div className="glass-card p-12 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500/20 to-primary-600/20 mb-6">
            <Icons.building className="w-10 h-10 text-primary-400" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--foreground)] mb-2">
            No Accounts Connected
          </h2>
          <p className="text-[var(--muted)] mb-6 max-w-md mx-auto">
            Connect your bank accounts to start tracking your finances.
          </p>
          <PlaidLinkButton onSuccess={handleLinkSuccess} />
        </div>
      )}

      {/* Link Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-card p-8 max-w-md w-full animate-fade-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[var(--foreground)]">Connect Bank</h2>
              <button
                onClick={() => setShowLinkModal(false)}
                className="p-2 rounded-lg hover:bg-[var(--card-hover)] transition-colors"
              >
                <Icons.x className="w-5 h-5 text-[var(--muted)]" />
              </button>
            </div>
            <p className="text-[var(--muted)] mb-6">
              Securely connect your bank account using Plaid.
            </p>
            <PlaidLinkButton
              onSuccess={handleLinkSuccess}
              onExit={() => setShowLinkModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

