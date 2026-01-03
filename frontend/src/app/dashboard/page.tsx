'use client';

import { useEffect, useState, useCallback } from 'react';
import { getToken } from '@/lib/auth';
import {
  getAccounts,
  getTransactions,
  getSpendingByCategory,
  syncTransactions,
  Account,
  Transaction,
  SpendingByCategory,
} from '@/lib/api';
import { getLastNDays, formatCurrency } from '@/lib/utils';
import { Icons } from '@/components/Icons';
import { StatCard } from '@/components/StatCard';
import { SpendingChart } from '@/components/SpendingChart';
import { TransactionItem } from '@/components/TransactionItem';
import { PlaidLinkButton } from '@/components/PlaidLink';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [spending, setSpending] = useState<SpendingByCategory[]>([]);
  const [stats, setStats] = useState({
    totalBalance: 0,
    totalSpending: 0,
    totalIncome: 0,
    transactionCount: 0,
  });
  const [showLinkModal, setShowLinkModal] = useState(false);

  const fetchData = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    try {
      const { startDate, endDate } = getLastNDays(30);

      const [accountsRes, transactionsRes, spendingRes] = await Promise.all([
        getAccounts(token),
        getTransactions(token, { start_date: startDate, end_date: endDate, limit: 10 }),
        getSpendingByCategory(token, startDate, endDate),
      ]);

      setAccounts(accountsRes.accounts);
      setTransactions(transactionsRes.transactions);
      setSpending(spendingRes.spending);
      setStats({
        totalBalance: accountsRes.total_balance,
        totalSpending: transactionsRes.total_spending,
        totalIncome: transactionsRes.total_income,
        transactionCount: transactionsRes.total_count,
      });
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSync = async () => {
    const token = getToken();
    if (!token) return;

    setSyncing(true);
    try {
      await syncTransactions(token);
      await fetchData();
    } catch (error) {
      console.error('Failed to sync:', error);
    } finally {
      setSyncing(false);
    }
  };

  const handleLinkSuccess = () => {
    setShowLinkModal(false);
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex items-center gap-3 text-[var(--muted)]">
          <Icons.loader className="w-6 h-6 animate-spin text-primary-500" />
          <span>Loading dashboard...</span>
        </div>
      </div>
    );
  }

  const hasAccounts = accounts.length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--foreground)] mb-1">Dashboard</h1>
          <p className="text-[var(--muted)]">Your financial overview for the last 30 days</p>
        </div>
        <div className="flex items-center gap-3">
          {hasAccounts && (
            <button
              onClick={handleSync}
              disabled={syncing}
              className="btn-secondary flex items-center gap-2"
            >
              <Icons.refresh className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync'}
            </button>
          )}
          <button
            onClick={() => setShowLinkModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Icons.plus className="w-4 h-4" />
            Add Account
          </button>
        </div>
      </div>

      {/* Empty State */}
      {!hasAccounts && (
        <div className="glass-card p-12 text-center animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500/20 to-primary-600/20 mb-6">
            <Icons.building className="w-10 h-10 text-primary-400" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--foreground)] mb-2">
            Connect Your First Bank
          </h2>
          <p className="text-[var(--muted)] mb-6 max-w-md mx-auto">
            Link your Chase, Wells Fargo, or other bank accounts to start tracking your spending automatically.
          </p>
          <PlaidLinkButton onSuccess={handleLinkSuccess} />
        </div>
      )}

      {/* Stats */}
      {hasAccounts && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Balance"
            value={stats.totalBalance}
            icon={Icons.wallet}
            color="blue"
            delay={0}
          />
          <StatCard
            title="Monthly Spending"
            value={stats.totalSpending}
            icon={Icons.arrowUpRight}
            color="red"
            delay={100}
          />
          <StatCard
            title="Monthly Income"
            value={stats.totalIncome}
            icon={Icons.arrowDownLeft}
            color="green"
            delay={200}
          />
          <StatCard
            title="Transactions"
            value={stats.transactionCount}
            icon={Icons.transactions}
            color="orange"
            delay={300}
          />
        </div>
      )}

      {/* Main Content */}
      {hasAccounts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Spending by Category */}
          <div className="glass-card p-6 animate-fade-in stagger-2">
            <h2 className="text-lg font-semibold text-[var(--foreground)] mb-6 flex items-center gap-2">
              <Icons.analytics className="w-5 h-5 text-primary-400" />
              Spending by Category
            </h2>
            <SpendingChart data={spending} />
          </div>

          {/* Recent Transactions */}
          <div className="glass-card p-6 animate-fade-in stagger-3">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-[var(--foreground)] flex items-center gap-2">
                <Icons.transactions className="w-5 h-5 text-primary-400" />
                Recent Transactions
              </h2>
              <a
                href="/dashboard/transactions"
                className="text-sm text-primary-400 hover:text-primary-300 transition-colors"
              >
                View all →
              </a>
            </div>
            <div className="space-y-1">
              {transactions.length > 0 ? (
                transactions.map((tx) => (
                  <TransactionItem key={tx.id} transaction={tx} />
                ))
              ) : (
                <div className="text-center py-8 text-[var(--muted)]">
                  No transactions yet
                </div>
              )}
            </div>
          </div>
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
              Securely connect your bank account using Plaid. Your credentials are never stored on our servers.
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

