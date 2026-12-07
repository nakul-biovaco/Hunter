import React from 'react';
import { HeroProgressBar } from './HeroProgressBar';
import { SavingsScoreMiniCard } from './SavingsScoreMiniCard';
import { KpiGrid } from './KpiGrid';
import { TodayCard } from './TodayCard';
import { MilestonesCard } from './MilestonesCard';
import { RecentTransactionsCard } from './RecentTransactionsCard';
import { ShoppingBag, Calculator, CheckSquare, ChevronRight, BookOpen, Gauge } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { formatINR } from '../../lib/formatters';

const ShortcutCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  sub: string;
  onClick: () => void;
  iconBg?: string;
}> = ({ icon, label, sub, onClick, iconBg = 'bg-[#0047AB] text-[#FFC700]' }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-3 p-4 rounded-2xl bg-white border-2 border-[#FFC700]/60 text-left active:scale-[0.98] transition-all tap-highlight w-full shadow-card hover:border-[#0047AB]"
  >
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${iconBg}`}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-bold text-[#121212] truncate">{label}</p>
      <p className="text-[11px] text-slate-600 truncate">{sub}</p>
    </div>
    <ChevronRight className="w-4 h-4 text-[#0047AB] shrink-0" />
  </button>
);

export const DashboardView: React.FC = () => {
  const { setActivePage, checklist, metrics, savingsScore } = useHunter();

  const completedTasks = checklist.filter((t) => t.status === 'completed').length;

  return (
    <div className="space-y-4 pb-6">
      {/* 1. Hero Balance & Cash Split */}
      <HeroProgressBar />

      {/* 2. SAVESCORE Mini Card */}
      <SavingsScoreMiniCard />

      {/* 3. Today Quick Save */}
      <TodayCard />

      {/* 3. Stats Grid */}
      <div>
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-1">Financial Metrics</p>
        <KpiGrid />
      </div>

      {/* 4. Milestones */}
      <MilestonesCard />

      {/* 5. Recent Transactions */}
      <RecentTransactionsCard />

      {/* 6. Quick Nav Shortcuts */}
      <div>
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3 px-1">Purchase Tools</p>
        <div className="space-y-2">
          <ShortcutCard
            icon={<BookOpen className="w-[18px] h-[18px]" />}
            label="Cash & Book Khata"
            sub={`Cash ${formatINR(metrics.cashInHand)} · In Book ${formatINR(metrics.balanceInBook)} (${metrics.activeReceivablesCount} pending)`}
            onClick={() => setActivePage('cash-book')}
            iconBg="bg-[#FF5E1A] text-white"
          />
          <ShortcutCard
            icon={<Gauge className="w-[18px] h-[18px]" />}
            label="SAVESCORE (300–900)"
            sub={`SAVESCORE ${savingsScore.score}/900 (${savingsScore.grade}) · Boost tips & simulator`}
            onClick={() => setActivePage('savings-score')}
            iconBg="bg-[#0047AB] text-[#FFC700]"
          />
          <ShortcutCard
            icon={<ShoppingBag className="w-[18px] h-[18px]" />}
            label="Purchase Planner"
            sub="On-road price & accessories breakdown"
            onClick={() => setActivePage('purchase-planner')}
            iconBg="bg-[#FFC700] text-[#0047AB]"
          />
          <ShortcutCard
            icon={<Calculator className="w-[18px] h-[18px]" />}
            label="Loan Calculator"
            sub="EMI calculator for bike financing"
            onClick={() => setActivePage('loan-calculator')}
            iconBg="bg-[#D91E2A] text-white"
          />
          <ShortcutCard
            icon={<CheckSquare className="w-[18px] h-[18px]" />}
            label="Purchase Checklist"
            sub={`${completedTasks} of ${checklist.length} delivery steps done`}
            onClick={() => setActivePage('checklist')}
            iconBg="bg-[#0047AB] text-white"
          />
        </div>
      </div>
    </div>
  );
};
