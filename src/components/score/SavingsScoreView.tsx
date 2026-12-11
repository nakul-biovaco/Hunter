import React, { useState, useMemo } from 'react';
import {
  Gauge,
  Sparkles,
  TrendingUp,
  Flame,
  ShieldCheck,
  Sliders,
  ArrowUpRight,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useHunter } from '../../context/HunterContext';
import { calculateSavingsScore } from '../../lib/savings-score';
import { SavingsScoreGauge } from './SavingsScoreGauge';
import { PageHeader } from '../common/PageHeader';
import { formatINR, formatDate } from '../../lib/formatters';

export const SavingsScoreView: React.FC = () => {
  const {
    goal,
    transactions,
    bookEntries,
    metrics,
    savingsScore,
    scoreHistory,
    setIsQuickAddOpen,
    setActivePage,
  } = useHunter();

  const [simDeposit, setSimDeposit] = useState<number>(metrics.todayPlannedSavings || 1000);
  const [simRecoverBook, setSimRecoverBook] = useState<number>(
    Math.min(metrics.balanceInBook, metrics.overdueBookAmount || metrics.balanceInBook)
  );

  const simulated = useMemo(() => {
    return calculateSavingsScore(goal, transactions, bookEntries, metrics, {
      extraDepositToday: simDeposit,
      recoverBookAmount: simRecoverBook,
    });
  }, [goal, transactions, bookEntries, metrics, simDeposit, simRecoverBook]);

  const simDelta = simulated.score - savingsScore.score;

  const chartData = useMemo(() => {
    const data = scoreHistory.map((pt) => ({
      date: formatDate(pt.date, 'short'),
      score: pt.score,
    }));
    if (data.length === 1) {
      return [
        { date: 'Start', score: Math.max(300, data[0].score - 12) },
        ...data,
      ];
    }
    return data;
  }, [scoreHistory]);

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
      <PageHeader
        title="SAVESCORE"
        subtitle="300–900 savings discipline & ability index"
        icon={<Gauge className="w-4 h-4" />}
        right={
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${savingsScore.badgeClass}`}>
            {savingsScore.grade}
          </span>
        }
      />

      {/* Main SAVESCORE Gauge Card */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-card">
        <div className="h-2 bg-[#FFC700] w-full relative overflow-hidden">
          <svg
            className="absolute right-0 top-0 h-full w-24 pointer-events-none"
            viewBox="0 0 96 8"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon points="8,8 14,0 20,0 14,8" fill="#FFFFFF" />
            <polygon points="22,8 28,0 34,0 28,8" fill="#FFFFFF" />
            <polygon points="36,8 42,0 48,0 42,8" fill="#FFFFFF" />
            <polygon points="50,8 56,0 62,0 56,8" fill="#FFFFFF" />
            <polygon points="64,8 70,0 76,0 70,8" fill="#FFFFFF" />
            <polygon points="78,8 84,0 90,0 84,8" fill="#FFFFFF" />
          </svg>
        </div>
        <div className="h-[3px] bg-[#133B6B] w-full" />
        <div className="p-5">
          <SavingsScoreGauge
            score={savingsScore.score}
            grade={savingsScore.grade}
            accentHex={savingsScore.accentHex}
            size="lg"
          />

          <p className="text-xs text-center text-slate-600 font-medium mt-3 px-2">
            {savingsScore.tagline}
          </p>

          {/* 3 Key SAVESCORE Summary Pills */}
          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100">
            <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-2.5 text-center">
              <p className="text-[10px] text-slate-500 font-semibold">Savings Ability</p>
              <p className="text-xs font-black font-mono text-slate-900 mt-0.5">
                {formatINR(savingsScore.savingsAbilityPerDay)}/d
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-2.5 text-center">
              <p className="text-[10px] text-slate-500 font-semibold">Active Streak</p>
              <p className="text-xs font-black font-mono text-emerald-700 mt-0.5 flex items-center justify-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                {savingsScore.streakDays}d
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-2.5 text-center">
              <p className="text-[10px] text-slate-500 font-semibold">Liquid Cash</p>
              <p className="text-xs font-black font-mono text-[#133B6B] mt-0.5">
                {Math.round(savingsScore.cashLiquidityRatio * 100)}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Score Boosters (SAVESCORE Recommendations) */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">How to Boost Your Score</h3>
          </div>
          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Action Plan
          </span>
        </div>

        <div className="space-y-2">
          {savingsScore.tips.map((tip) => (
            <div
              key={tip.id}
              onClick={() => {
                if (tip.id === 'tip-overdue' || tip.id === 'tip-book') {
                  setActivePage('cash-book');
                } else if (tip.id === 'tip-today' || tip.id === 'tip-streak') {
                  setIsQuickAddOpen(true);
                }
              }}
              className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3 cursor-pointer hover:border-emerald-300 active:scale-[0.99] transition-all"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 font-mono font-black text-xs flex items-center justify-center shrink-0">
                +{tip.estimatedBoost}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900">{tip.title}</p>
                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{tip.description}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* 5 Weighted SAVESCORE Factors Breakdown */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card space-y-3.5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">SAVESCORE Breakdown</h3>
          <p className="text-[11px] text-slate-500">5 core savings pillars — 300 base + 600 performance pts</p>
        </div>

        <div className="space-y-3">
          {savingsScore.pillars.map((p) => {
            const pct = Math.min(100, Math.round((p.earned / p.maxPoints) * 100));
            const barColor =
              p.rating === 'excellent'
                ? 'bg-[#133B6B]'
                : p.rating === 'good'
                  ? 'bg-[#FFC700]'
                  : p.rating === 'fair'
                    ? 'bg-[#E85D1A]'
                    : 'bg-[#D93829]';
            const pillColor =
              p.rating === 'excellent'
                ? 'text-[#133B6B] bg-[#EDF2F9] border-[#133B6B]/20'
                : p.rating === 'good'
                  ? 'text-[#0E2D54] bg-[#FFF8DB] border-[#FFC700]'
                  : p.rating === 'fair'
                    ? 'text-[#E85D1A] bg-[#FFF4EC] border-[#E85D1A]/25'
                    : 'text-[#D93829] bg-[#FFF1EF] border-[#D93829]/25';

            return (
              <div key={p.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">{p.label}</span>
                      <span className="text-[10px] font-mono text-slate-400">({p.weightPct}%)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{p.subLabel}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-black font-mono text-slate-900">
                      {p.earned}/{p.maxPoints}
                    </span>
                    <div className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border mt-0.5 ${pillColor}`}>
                      {p.statusText}
                    </div>
                  </div>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive "What-If" Score Simulator */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-700" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">What-If Score Simulator</h3>
              <p className="text-[11px] text-slate-500">Preview your score impact before saving or collecting</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-lg font-black font-mono text-emerald-700">{simulated.score}</span>
            {simDelta !== 0 && (
              <p className="text-[10px] font-bold font-mono text-emerald-600">
                {simDelta > 0 ? `+${simDelta}` : simDelta} pts
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">Save Extra Today</span>
              <span className="font-mono font-bold text-emerald-700">{formatINR(simDeposit)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={25000}
              step={250}
              value={simDeposit}
              onChange={(e) => setSimDeposit(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>

          {metrics.balanceInBook > 0 && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Recover from Book</span>
                <span className="font-mono font-bold text-amber-700">{formatINR(simRecoverBook)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.ceil(metrics.balanceInBook)}
                step={Math.max(100, Math.round(metrics.balanceInBook / 20))}
                value={simRecoverBook}
                onChange={(e) => setSimRecoverBook(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>
          )}
        </div>

        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {simDelta > 0 ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            ) : (
              <AlertCircle className="w-4 h-4 text-emerald-700" />
            )}
            <span className="text-xs font-semibold text-emerald-950">
              Projected Tier: <strong>{simulated.grade}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsQuickAddOpen(true)}
            className="text-xs font-bold text-emerald-800 flex items-center gap-1 hover:underline"
          >
            Deposit Now <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Score Trend Chart */}
      {chartData.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">Score History Trend</h3>
            </div>
            <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              300–900 Scale
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE3ED" />
                <XAxis dataKey="date" stroke="#4D617C" fontSize={10} />
                <YAxis domain={[300, 900]} stroke="#4D617C" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#DCE3ED',
                    borderRadius: '14px',
                    color: '#102A4C',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#133B6B"
                  strokeWidth={2.5}
                  fill="#133B6B"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

