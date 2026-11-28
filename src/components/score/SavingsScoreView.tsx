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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Hunter Savings Score</h2>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${savingsScore.badgeClass}`}>
              {savingsScore.grade}
            </span>
          </div>
          <p className="text-xs text-slate-500">CIBIL-style 300–900 discipline & savings ability index</p>
        </div>
        <div className="w-9 h-9 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
          <Gauge className="w-5 h-5" />
        </div>
      </div>

      {/* Main CIBIL Gauge Card */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card">
        <SavingsScoreGauge
          score={savingsScore.score}
          grade={savingsScore.grade}
          accentHex={savingsScore.accentHex}
          size="lg"
        />

        <p className="text-xs text-center text-slate-600 font-medium mt-3 px-2">
          {savingsScore.tagline}
        </p>

        {/* 3 Key CIBIL Summary Pills */}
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
            <p className="text-xs font-black font-mono text-slate-900 mt-0.5">
              {Math.round(savingsScore.cashLiquidityRatio * 100)}%
            </p>
          </div>
        </div>
      </div>

      {/* Score Boosters (CIBIL Report Recommendations) */}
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

      {/* 5 Weighted CIBIL Factors Breakdown */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-card space-y-3.5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Score Factor Breakdown</h3>
          <p className="text-[11px] text-slate-500">Just like CIBIL credit pillars — 300 base + 600 performance pts</p>
        </div>

        <div className="space-y-3">
          {savingsScore.pillars.map((p) => {
            const pct = Math.min(100, Math.round((p.earned / p.maxPoints) * 100));
            const barColor =
              p.rating === 'excellent'
                ? 'bg-emerald-600'
                : p.rating === 'good'
                ? 'bg-blue-600'
                : p.rating === 'fair'
                ? 'bg-amber-500'
                : 'bg-rose-600';
            const pillColor =
              p.rating === 'excellent'
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : p.rating === 'good'
                ? 'text-blue-700 bg-blue-50 border-blue-200'
                : p.rating === 'fair'
                ? 'text-amber-700 bg-amber-50 border-amber-200'
                : 'text-rose-700 bg-rose-50 border-rose-200';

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
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                <YAxis domain={[300, 900]} stroke="#94a3b8" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '14px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#scoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

