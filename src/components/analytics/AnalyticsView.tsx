import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Line,
} from 'recharts';
import { Download, LineChart } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { formatINR, formatDate } from '../../lib/formatters';
import { PageHeader } from '../common/PageHeader';
import { HunterHeroCard } from '../common/HunterHeroCard';

type TimeFilter = '7d' | '30d' | 'current_month' | 'prev_month' | 'all';

export const AnalyticsView: React.FC = () => {
  const { transactions, metrics, goal, exportReportCSV } = useHunter();
  const [filter, setFilter] = useState<TimeFilter>('30d');

  const filteredTx = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return transactions.filter((t) => {
      const txDate = new Date(t.transaction_date);

      if (filter === '7d') {
        const d7 = new Date();
        d7.setDate(now.getDate() - 7);
        return txDate >= d7;
      }
      if (filter === '30d') {
        const d30 = new Date();
        d30.setDate(now.getDate() - 30);
        return txDate >= d30;
      }
      if (filter === 'current_month') {
        return txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonth;
      }
      if (filter === 'prev_month') {
        const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
        return (
          txDate.getFullYear() === prevMonthDate.getFullYear() &&
          txDate.getMonth() === prevMonthDate.getMonth()
        );
      }
      return true;
    });
  }, [transactions, filter]);

  const cumulativeData = useMemo(() => {
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
    );

    let running = Number(goal.opening_balance) || 0;
    const map = new Map<string, number>();

    sorted.forEach((t) => {
      const amt = Number(t.amount);
      if (t.transaction_type === 'deposit') running += amt;
      else running -= amt;
      map.set(t.transaction_date, running);
    });

    const target = Number(goal.target_amount);

    return Array.from(map.entries()).map(([d, val]) => ({
      date: formatDate(d, 'short'),
      balance: val,
      target,
    }));
  }, [transactions, goal]);

  const monthlyData = useMemo(() => {
    const map = new Map<string, { deposits: number; withdrawals: number; net: number }>();

    transactions.forEach((tx) => {
      const d = new Date(tx.transaction_date);
      const key = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      const entry = map.get(key) || { deposits: 0, withdrawals: 0, net: 0 };
      const amt = Number(tx.amount);

      if (tx.transaction_type === 'deposit') {
        entry.deposits += amt;
        entry.net += amt;
      } else {
        entry.withdrawals += amt;
        entry.net -= amt;
      }
      map.set(key, entry);
    });

    return Array.from(map.entries()).map(([month, data]) => ({
      month,
      deposits: data.deposits,
      withdrawals: data.withdrawals,
      net: data.net,
    }));
  }, [transactions]);

  const stats = useMemo(() => {
    const deposits = transactions.filter((t) => t.transaction_type === 'deposit');
    const totalDeposited = deposits.reduce((sum, t) => sum + Number(t.amount), 0);

    let bestDay = { date: 'N/A', amount: 0 };
    const dayMap = new Map<string, number>();
    deposits.forEach((t) => {
      const sum = (dayMap.get(t.transaction_date) || 0) + Number(t.amount);
      dayMap.set(t.transaction_date, sum);
      if (sum > bestDay.amount) {
        bestDay = { date: t.transaction_date, amount: sum };
      }
    });

    const activeDays = Math.max(1, dayMap.size);
    const avgDaily = Math.round(totalDeposited / activeDays);

    return {
      totalSavings: metrics.currentBalance,
      avgDaily,
      bestDay: bestDay.amount > 0 ? `${formatINR(bestDay.amount)}` : 'N/A',
      missedSavingDays: Math.max(0, 30 - dayMap.size),
    };
  }, [transactions, metrics.currentBalance]);

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
      <PageHeader
        title="Stats & Analytics"
        subtitle="Savings progress & historical pace"
        icon={<LineChart className="w-4 h-4" />}
        right={
          <button
            onClick={exportReportCSV}
            title="Export CSV"
            className="w-9 h-9 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#133B6B] hover:border-[#133B6B]/40 active:scale-95 transition-all tap-highlight shadow-sm"
          >
            <Download className="w-4 h-4" />
          </button>
        }
      />

      {/* Unified Hunter 350 Tank Performance Hero Card */}
      <HunterHeroCard
        footer={
          <div className="grid grid-cols-3 divide-x divide-white/15">
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Daily Avg</p>
              <p className="text-xs font-bold font-mono text-white">{formatINR(stats.avgDaily)}</p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Best Day</p>
              <p className="text-xs font-bold font-mono text-[#FFC700]">{stats.bestDay}</p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Zero (30D)</p>
              <p className="text-xs font-bold font-mono text-white">{stats.missedSavingDays}d</p>
            </div>
          </div>
        }
      >
        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-white/75 uppercase tracking-wider">Net Accumulated</p>
            <p className="text-2xl font-black font-mono text-[#FFC700] mt-0.5">
              {formatINR(stats.totalSavings)}
            </p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/20">
            {metrics.isPaceAhead ? 'Ahead of Pace' : 'Active Pace'}
          </span>
        </div>
      </HunterHeroCard>

      {/* Time filter pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {(
          [
            { id: '7d', label: '7D' },
            { id: '30d', label: '30D' },
            { id: 'current_month', label: 'This Month' },
            { id: 'prev_month', label: 'Last Month' },
            { id: 'all', label: 'All Time' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setFilter(item.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all tap-highlight ${
              filter === item.id
                ? 'bg-[#133B6B] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-[#133B6B]/40'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Chart 1: Cumulative Growth */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">Savings Growth Curve</h3>
          <p className="text-[11px] text-slate-500">Climbing towards ₹1,30,000 target</p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cumulativeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE3ED" />
              <XAxis dataKey="date" stroke="#4D617C" fontSize={10} />
              <YAxis stroke="#4D617C" fontSize={10} tickFormatter={(v) => `₹${v / 1000}k`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#DCE3ED',
                  borderRadius: '16px',
                  color: '#102A4C',
                  boxShadow: '0 4px 20px rgba(16,42,76,0.08)',
                  fontSize: '12px',
                }}
                formatter={(val: any) => [formatINR(val), 'Balance']}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#133B6B"
                strokeWidth={2.5}
                fill="#133B6B"
                fillOpacity={0.12}
              />
              <Line
                type="monotone"
                dataKey="target"
                stroke="#E85D1A"
                strokeDasharray="4 4"
                strokeWidth={1.8}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Monthly Comparison */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">Monthly Deposits vs Expenses</h3>
          <p className="text-[11px] text-slate-500">Inflow compared to withdrawals</p>
        </div>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" />
              <XAxis dataKey="month" stroke="#7B8CA3" fontSize={10} />
              <YAxis stroke="#7B8CA3" fontSize={10} tickFormatter={(v) => `₹${v / 1000}k`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#DCE3ED',
                  borderRadius: '16px',
                  color: '#102A4C',
                  boxShadow: '0 4px 20px rgba(16,42,76,0.08)',
                  fontSize: '12px',
                }}
                formatter={(val: any) => formatINR(val)}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: '#4D617C' }} />
              <Bar dataKey="deposits" fill="#133B6B" name="Deposits" radius={[6, 6, 0, 0]} />
              <Bar dataKey="withdrawals" fill="#D93829" name="Expenses" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
