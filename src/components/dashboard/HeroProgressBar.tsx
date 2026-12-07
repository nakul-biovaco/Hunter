import React from 'react';
import { Bike, Calendar, Wallet, BookOpen, ChevronRight } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { formatINR, formatPercent } from '../../lib/formatters';
import { maskCurrency } from '../../lib/security';

export const HeroProgressBar: React.FC = () => {
  const { metrics, goal, milestones, setActivePage, isPrivacyMasked } = useHunter();

  const pct = Math.min(100, Math.max(0, metrics.progressPercentage));
  const nextMilestone = milestones.find((m) => !m.isAchieved);
  const isGoalAchieved = metrics.targetAchieved;
  const fmt = (v: number) => (isPrivacyMasked ? maskCurrency() : formatINR(v));

  return (
    <div className="bg-[#FFC700] text-[#121212] border-2 border-[#0047AB]/25 rounded-3xl overflow-hidden shadow-elevated">
      {/* Racing Tri-Stripe: Cobalt Blue + Signal Orange + Crimson Red */}
      <div className="h-2 w-full bg-gradient-to-r from-[#0047AB] via-[#FF5E1A] to-[#D91E2A]" />

      {/* Top Banner */}
      <div className="px-5 pt-4 pb-4">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0047AB] flex items-center justify-center shadow-sm">
              <Bike className="w-5 h-5 text-[#FFC700]" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#002B6B] leading-tight">{goal.bike_model}</h2>
              <p className="text-[11px] text-[#D91E2A] font-extrabold mt-0.5">
                {goal.bike_variant} · {goal.bike_colour}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0047AB] text-white shadow-sm">
            <Calendar className="w-3 h-3 text-[#FFC700]" />
            <span className="text-[10px] font-bold">{metrics.daysRemaining}d left</span>
          </div>
        </div>

        {/* Main Balance Display */}
        <div className="mb-1">
          <p className="text-xs text-[#003888] font-bold uppercase tracking-wider mb-1">Total Saved</p>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[40px] font-black text-[#002B6B] tracking-tight leading-none font-mono">
              ₹{(metrics.currentBalance).toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-sm text-[#121212]/80 font-semibold mt-1.5">
            of <span className="text-[#0047AB] font-black">{formatINR(metrics.targetAmount)}</span> target
          </p>

          {/* Cash in Hand vs Balance in Book Quick Split */}
          <button
            type="button"
            onClick={() => setActivePage('cash-book')}
            className="mt-3 w-full grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-white/95 border-2 border-[#0047AB]/20 hover:border-[#0047AB] transition-all text-left shadow-sm"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-[#0047AB] text-[#FFC700] flex items-center justify-center shrink-0">
                <Wallet className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-[#0047AB] leading-none">Cash in Hand</p>
                <p className="text-xs font-black font-mono text-[#121212] mt-0.5 truncate">{fmt(metrics.cashInHand)}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-1 min-w-0 pl-2 border-l border-[#0047AB]/15">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-[#FF5E1A] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-[#FF5E1A] leading-none">In Book</p>
                  <p className="text-xs font-black font-mono text-[#121212] mt-0.5 truncate">{fmt(metrics.balanceInBook)}</p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#0047AB] shrink-0" />
            </div>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 mb-1">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[11px] font-extrabold text-[#003888] uppercase tracking-wider">Progress</span>
            <span className="text-sm font-black text-[#0047AB] font-mono bg-white/80 px-2 py-0.5 rounded-full">
              {formatPercent(pct)}
            </span>
          </div>
          <div className="w-full h-3.5 bg-white/85 rounded-full overflow-hidden border border-[#0047AB]/20">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${isGoalAchieved ? 'bg-[#0047AB]' : 'progress-shimmer'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {nextMilestone && (
            <div className="mt-2 flex justify-between items-center">
              <span className="text-[10px] text-[#002B6B] font-bold">
                Next: <span className="text-[#D91E2A] font-black">{formatINR(nextMilestone.amount)}</span>
              </span>
              <span className="text-[10px] text-[#121212]/80 font-bold">
                {formatINR(nextMilestone.remainingToMilestone)} more
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Stats Row in Cobalt Blue */}
      <div className="grid grid-cols-3 bg-[#0047AB] text-white divide-x divide-white/20">
        <div className="px-4 py-3 text-center">
          <p className="text-[10px] text-white/75 uppercase tracking-wide font-semibold mb-0.5">Remaining</p>
          <p className="text-sm font-black font-mono">{formatINR(metrics.remainingAmount)}</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className="text-[10px] text-[#FFC700] uppercase tracking-wide font-semibold mb-0.5">Daily Goal</p>
          <p className="text-sm font-black text-[#FFC700] font-mono">{formatINR(metrics.dailyRequiredSavings)}</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className="text-[10px] text-white/75 uppercase tracking-wide font-semibold mb-0.5">Weekly</p>
          <p className="text-sm font-black font-mono">{formatINR(metrics.weeklyRequiredSavings)}</p>
        </div>
      </div>
    </div>
  );
};
