import React from 'react';
import { ChevronRight, Flame, Sparkles } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { SavingsScoreGauge } from '../score/SavingsScoreGauge';

export const SavingsScoreMiniCard: React.FC = () => {
  const { savingsScore, setActivePage } = useHunter();
  const topTip = savingsScore.tips[0];

  return (
    <button
      type="button"
      onClick={() => setActivePage('savings-score')}
      className="w-full text-left bg-white border-2 border-[#0047AB]/25 rounded-3xl p-4 shadow-card hover:border-[#0047AB] active:scale-[0.99] transition-all tap-highlight relative overflow-hidden"
    >
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-[#FFC700] via-[#FF5E1A] to-[#0047AB]" />
      <div className="flex items-center gap-4 pl-1.5">
        <div className="shrink-0">
          <SavingsScoreGauge
            score={savingsScore.score}
            grade={savingsScore.grade}
            accentHex={savingsScore.accentHex}
            size="sm"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              SAVESCORE · 300–900
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${savingsScore.badgeClass}`}>
              {savingsScore.grade}
            </span>
          </div>

          <p className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">
            {savingsScore.tagline}
          </p>

          <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              {savingsScore.streakDays}d Streak
            </span>
            {topTip && topTip.estimatedBoost > 0 && (
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 truncate">
                <Sparkles className="w-3 h-3" />
                +{topTip.estimatedBoost} pts possible
              </span>
            )}
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
      </div>
    </button>
  );
};

