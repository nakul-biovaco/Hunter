import React, { useState } from 'react';
import { Bike, Calendar, Wallet, BookOpen, ChevronRight, Pencil } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { formatDate, formatINR, formatPercent } from '../../lib/formatters';
import { maskCurrency } from '../../lib/security';
import { HunterHeroCard } from '../common/HunterHeroCard';
import { QuickGoalModal } from '../common/QuickGoalModal';

export const HeroProgressBar: React.FC = () => {
  const { metrics, goal, milestones, setActivePage, isPrivacyMasked } = useHunter();
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);

  const pct = Math.min(100, Math.max(0, metrics.progressPercentage));
  const nextMilestone = milestones.find((m) => !m.isAchieved);
  const fmt = (v: number) => (isPrivacyMasked ? maskCurrency() : formatINR(v));

  return (
    <>
    <HunterHeroCard
      className="shadow-elevated"
      footer={
        <div className="grid grid-cols-3 text-white divide-x divide-white/15">
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Remaining</p>
            <p className="text-sm font-bold font-mono">{formatINR(metrics.remainingAmount)}</p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] text-[#FFC700] uppercase tracking-wide mb-0.5">Daily Goal</p>
            <p className="text-sm font-bold text-[#FFC700] font-mono">{formatINR(metrics.dailyRequiredSavings)}</p>
          </div>
          <div className="px-4 py-3 text-center">
            <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Weekly</p>
            <p className="text-sm font-bold font-mono">{formatINR(metrics.weeklyRequiredSavings)}</p>
          </div>
        </div>
      }
    >
      {/* Top Banner */}
      <div className="px-5 pt-4 pb-4">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFC700] flex items-center justify-center shadow-sm">
              <Bike className="w-5 h-5 text-[#133B6B]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">{goal.bike_model}</h2>
              <p className="text-[11px] text-[#FFC700] font-semibold mt-0.5">
                {goal.bike_variant} · {goal.bike_colour}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsGoalModalOpen(true)}
            title="Change Target Date or Amount"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 active:scale-95 transition-all tap-highlight"
          >
            <Calendar className="w-3 h-3 text-[#FFC700]" />
            <span className="text-[10px] font-semibold text-white">
              {metrics.daysRemaining}d · {formatDate(goal.target_date, 'short')}
            </span>
            <Pencil className="w-2.5 h-2.5 text-[#FFC700]" />
          </button>
        </div>

        {/* Main Balance Display */}
        <div className="mb-1">
          <p className="text-[11px] text-white/75 font-semibold uppercase tracking-wider mb-1">Total Saved</p>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[38px] font-black text-[#FFC700] tracking-tight leading-none font-mono">
              ₹{(metrics.currentBalance).toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-sm text-white/75 mt-1.5">
            of <span className="text-white font-semibold">{formatINR(metrics.targetAmount)}</span> target
          </p>

          {/* Cash in Hand vs Balance in Book Split */}
          <button
            type="button"
            onClick={() => setActivePage('cash-book')}
            className="mt-3.5 w-full grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-white/10 border border-white/15 hover:bg-white/15 transition-colors text-left"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-white text-[#133B6B] flex items-center justify-center shrink-0">
                <Wallet className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-medium text-white/75 leading-none">Cash in Hand</p>
                <p className="text-xs font-bold font-mono text-white mt-0.5 truncate">{fmt(metrics.cashInHand)}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-1 min-w-0 pl-2 border-l border-white/15">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-[#E85D1A] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-white/75 leading-none">In Book</p>
                  <p className="text-xs font-bold font-mono text-[#FFC700] mt-0.5 truncate">{fmt(metrics.balanceInBook)}</p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-white/60 shrink-0" />
            </div>
          </button>
        </div>

        {/* Clean Flat Gold Progress Bar */}
        <div className="mt-4 mb-1">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[11px] font-semibold text-white/75 uppercase tracking-wider">Progress</span>
            <span className="text-sm font-black text-[#FFC700] font-mono">{formatPercent(pct)}</span>
          </div>
          <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out bg-[#FFC700]"
              style={{ width: `${pct}%` }}
            />
          </div>
          {nextMilestone && (
            <div className="mt-2 flex justify-between items-center">
              <span className="text-[10px] text-white/75">
                Next: <span className="text-[#FFC700] font-bold">{formatINR(nextMilestone.amount)}</span>
              </span>
              <span className="text-[10px] text-white/80 font-medium">
                {formatINR(nextMilestone.remainingToMilestone)} more
              </span>
            </div>
          )}
        </div>
      </div>
    </HunterHeroCard>

    <QuickGoalModal
      isOpen={isGoalModalOpen}
      onClose={() => setIsGoalModalOpen(false)}
    />
    </>
  );
};
