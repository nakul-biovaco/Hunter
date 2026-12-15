import React from 'react';
import { HeroProgressBar } from './HeroProgressBar';
import { SavingsScoreMiniCard } from './SavingsScoreMiniCard';
import { KpiGrid } from './KpiGrid';
import { TodayCard } from './TodayCard';
import { MilestonesCard } from './MilestonesCard';
import { RecentTransactionsCard } from './RecentTransactionsCard';
import { ShoppingBag, Calculator, CheckSquare, ChevronRight, BookOpen, Gauge } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { formatINR, formatDate } from '../../lib/formatters';

const ShortcutCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  sub: string;
  onClick: () => void;
  iconBg?: string;
}> = ({ icon, label, sub, onClick, iconBg = 'bg-[#EDF2F9] text-[#133B6B]' }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 text-left active:scale-[0.98] transition-all tap-highlight w-full shadow-card hover:border-[#133B6B]/35"
  >
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-bold text-[#102A4C] truncate">{label}</p>
      <p className="text-[11px] text-slate-500 truncate">{sub}</p>
    </div>
    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
  </button>
);

export const DashboardView: React.FC = () => {
  const {
    setActivePage,
    checklist,
    metrics,
    savingsScore,
    bookingDetails,
    expenditureSummary,
    loanPlan,
    loanCalculation,
    loanOffers,
  } = useHunter();

  const completedTasks = checklist.filter((t) => t.status === 'completed').length;

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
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
            iconBg="bg-[#FFF4EC] border border-[#E85D1A]/20 text-[#E85D1A]"
          />
          <ShortcutCard
            icon={<Gauge className="w-[18px] h-[18px]" />}
            label="SAVESCORE (300–900)"
            sub={`SAVESCORE ${savingsScore.score}/900 (${savingsScore.grade}) · Boost tips & simulator`}
            onClick={() => setActivePage('savings-score')}
            iconBg="bg-[#EDF2F9] border border-[#133B6B]/15 text-[#133B6B]"
          />
          <ShortcutCard
            icon={<ShoppingBag className="w-[18px] h-[18px]" />}
            label="Booking, Milestones & Expenditure"
            sub={
              bookingDetails.is_booked
                ? `ID ${bookingDetails.booking_id || 'Pending'} · ${bookingDetails.booked_in_name} · Spent ${formatINR(expenditureSummary.totalExpenditureTowardBooking)} · Del ${formatDate(bookingDetails.delivery_date, 'short')}`
                : `Booking ID, dates, milestone types & ${formatINR(expenditureSummary.totalExpenditureTowardBooking)} spent`
            }
            onClick={() => setActivePage('purchase-planner')}
            iconBg="bg-[#FFF8DB] border border-[#FFC700]/45 text-[#B45309]"
          />
          <ShortcutCard
            icon={<Calculator className="w-[18px] h-[18px]" />}
            label="Loan Comparison & EMI"
            sub={`${loanPlan.lender_name || 'Active Loan'} · ${formatINR(loanCalculation.emi)}/mo · Compare ${loanOffers.length} banks`}
            onClick={() => setActivePage('loan-calculator')}
            iconBg="bg-[#FFF1EF] border border-[#D93829]/15 text-[#D93829]"
          />
          <ShortcutCard
            icon={<CheckSquare className="w-[18px] h-[18px]" />}
            label="Purchase Checklist"
            sub={`${completedTasks} of ${checklist.length} delivery steps done`}
            onClick={() => setActivePage('checklist')}
            iconBg="bg-[#EDF2F9] border border-[#133B6B]/15 text-[#133B6B]"
          />
        </div>
      </div>
    </div>
  );
};
