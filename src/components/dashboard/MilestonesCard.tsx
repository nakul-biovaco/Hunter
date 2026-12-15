import React, { useState } from 'react';
import { Trophy, Check, Lock, Calendar, ChevronRight } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { formatINR, formatDate } from '../../lib/formatters';

export const MilestonesCard: React.FC = () => {
  const { milestones, bookingDetails, bookingMilestones, expenditureSummary, setActivePage } = useHunter();
  const [tab, setTab] = useState<'savings' | 'booking'>('savings');

  const achievedCount = milestones.filter((m) => m.isAchieved).length;
  const bookingDoneCount = bookingMilestones.filter((m) => m.status === 'completed').length;

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-card space-y-4">
      {/* Header + Mode Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FFF8DB] border border-[#FFC700]/50 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4 text-[#B45309]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">Milestones</h3>
            <p className="text-[10px] text-slate-500 truncate">
              {tab === 'savings'
                ? `${achievedCount} of ${milestones.length} savings tiers reached`
                : `${bookingDoneCount} of ${bookingMilestones.length} booking stages done`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F6F7FA] border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setTab('savings')}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
              tab === 'savings' ? 'bg-[#133B6B] text-[#FFC700]' : 'text-slate-600'
            }`}
          >
            Fund ({achievedCount}/{milestones.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('booking')}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
              tab === 'booking' ? 'bg-[#133B6B] text-[#FFC700]' : 'text-slate-600'
            }`}
          >
            Booking ({bookingDoneCount}/{bookingMilestones.length})
          </button>
        </div>
      </div>

      {tab === 'savings' ? (
        <div className="space-y-2">
          {milestones.map((m, idx) => {
            const isNext = !m.isAchieved && (idx === 0 || milestones[idx - 1].isAchieved);
            const isLocked = !m.isAchieved && !isNext;

            return (
              <div
                key={m.amount}
                className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                  m.isAchieved
                    ? 'bg-emerald-50/60 border-emerald-200'
                    : isNext
                    ? 'bg-slate-50 border-slate-300 shadow-sm'
                    : 'bg-slate-50/40 border-slate-100 opacity-50'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    m.isAchieved
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : isNext
                      ? 'bg-white border border-emerald-300 text-emerald-700 shadow-sm'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {m.isAchieved ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : isLocked ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <span className="text-[10px] font-black">{idx + 1}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-sm font-bold font-mono ${
                        m.isAchieved ? 'text-emerald-800' : isNext ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {formatINR(m.amount)}
                    </span>
                    {isNext && (
                      <span className="text-[9px] font-bold uppercase tracking-wide text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-full border border-emerald-200">
                        Next
                      </span>
                    )}
                  </div>
                  {isNext && (
                    <div className="mt-1.5 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-[#133B6B] h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${m.progressPercent}%` }}
                      />
                    </div>
                  )}
                </div>

                <div className="text-right shrink-0">
                  {m.isAchieved ? (
                    <span className="text-[10px] font-bold text-emerald-700">Done ✓</span>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-500">{formatINR(m.remainingToMilestone)} left</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Quick Booking Snapshot Strip */}
          <div className="p-3 rounded-2xl bg-[#EDF2F9] border border-[#133B6B]/20 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#133B6B] truncate">
                {bookingDetails.is_booked
                  ? `ID: ${bookingDetails.booking_id || 'Pending'} · ${bookingDetails.booked_in_name}`
                  : `Planned: ${bookingDetails.booked_in_name}`}
              </span>
              <span className="font-mono font-black text-[#133B6B] shrink-0">
                Spent {formatINR(expenditureSummary.totalExpenditureTowardBooking)}
              </span>
            </div>
            <p className="text-[10px] text-slate-600 flex items-center gap-1.5 flex-wrap">
              <Calendar className="w-3 h-3 text-[#133B6B]" />
              <span>Book: {formatDate(bookingDetails.booking_date, 'short')}</span>
              <span>•</span>
              <span>
                Delivery: {formatDate(bookingDetails.delivery_date, 'medium')} ({expenditureSummary.daysToDelivery}d)
              </span>
            </p>
          </div>

          {bookingMilestones.slice(0, 5).map((bm) => {
            const done = bm.status === 'completed';
            return (
              <div
                key={bm.id}
                className={`flex items-center justify-between gap-2 p-3 rounded-2xl border ${
                  done ? 'bg-[#EDF2F9]/70 border-[#133B6B]/20' : 'bg-slate-50 border-slate-200/80'
                }`}
              >
                <div className="min-w-0">
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#FFF8DB] text-[#133B6B] border border-[#FFC700]/60 inline-block mb-1">
                    {bm.milestone_type}
                  </span>
                  <p className="text-xs font-bold text-slate-900 truncate">{bm.title}</p>
                  <p className="text-[10px] text-slate-500">
                    {formatDate(bm.milestone_date, 'medium')}
                    {bm.reference_id ? ` · #${bm.reference_id}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-black font-mono text-[#133B6B]">
                    {bm.amount > 0 ? formatINR(bm.amount) : 'Check'}
                  </p>
                  <span className={`text-[10px] font-bold ${done ? 'text-[#133B6B]' : 'text-[#E85D1A]'}`}>
                    {done ? 'Done ✓' : 'Upcoming'}
                  </span>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setActivePage('purchase-planner')}
            className="w-full py-2.5 rounded-2xl bg-[#133B6B] text-[#FFC700] text-xs font-bold flex items-center justify-center gap-1 hover:bg-[#0E2D54] transition-colors"
          >
            Open Booking, Milestones & Expenditure <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
