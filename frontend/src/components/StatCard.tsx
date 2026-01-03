'use client';

import { LucideIcon } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color: 'green' | 'red' | 'blue' | 'orange';
  delay?: number;
}

const colorClasses = {
  green: {
    bg: 'from-primary-500/20 to-primary-600/20',
    icon: 'text-primary-400',
    glow: 'shadow-primary-500/20',
  },
  red: {
    bg: 'from-red-500/20 to-red-600/20',
    icon: 'text-red-400',
    glow: 'shadow-red-500/20',
  },
  blue: {
    bg: 'from-blue-500/20 to-blue-600/20',
    icon: 'text-blue-400',
    glow: 'shadow-blue-500/20',
  },
  orange: {
    bg: 'from-accent-500/20 to-accent-600/20',
    icon: 'text-accent-400',
    glow: 'shadow-accent-500/20',
  },
};

export function StatCard({ title, value, icon: Icon, trend, color, delay = 0 }: StatCardProps) {
  const colors = colorClasses[color];

  return (
    <div 
      className="glass-card p-6 animate-fade-in opacity-0"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors.bg} flex items-center justify-center shadow-lg ${colors.glow}`}>
          <Icon className={`w-6 h-6 ${colors.icon}`} />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-sm ${trend.isPositive ? 'text-primary-400' : 'text-red-400'}`}>
            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
          </div>
        )}
      </div>
      <p className="text-sm text-[var(--muted)] mb-1">{title}</p>
      <p className="text-2xl font-bold font-mono text-[var(--foreground)]">
        {formatCurrency(value)}
      </p>
    </div>
  );
}

