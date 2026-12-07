import type {
  BookEntry,
  CalculationMetrics,
  SavingsGoal,
  SavingsScorePillar,
  SavingsScoreResult,
  SavingsScoreTip,
  Transaction,
} from '../types';
import { getTodayString } from './formatters';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function addDays(dateStr: string, offsetDays: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function ratePillar(earned: number, max: number): 'excellent' | 'good' | 'fair' | 'poor' {
  const ratio = max > 0 ? earned / max : 1;
  if (ratio >= 0.85) return 'excellent';
  if (ratio >= 0.65) return 'good';
  if (ratio >= 0.42) return 'fair';
  return 'poor';
}

/**
 * SAVESCORE Engine (300 - 900)
 * Evaluates savings ability vs target pace, consistency streaks, milestone build,
 * withdrawal discipline, and cash-in-hand vs balance-in-book recovery health.
 */
export function calculateSavingsScore(
  goal: SavingsGoal,
  transactions: Transaction[],
  bookEntries: BookEntry[],
  metrics: CalculationMetrics,
  simulation?: {
    extraDepositToday?: number;
    recoverBookAmount?: number;
  }
): SavingsScoreResult {
  const today = getTodayString();
  const extraDep = Math.max(0, simulation?.extraDepositToday || 0);
  const extraRec = Math.min(metrics.balanceInBook, Math.max(0, simulation?.recoverBookAmount || 0));

  // Simulated adjusted values when running What-If Simulator
  const simBalance = metrics.currentBalance + extraDep;
  const simBalanceInBook = Math.max(0, metrics.balanceInBook - extraRec);
  const simCashInHand = simBalance - simBalanceInBook;
  const simRemaining = Math.max(0, metrics.targetAmount - simBalance);
  const simTargetAchieved = simBalance >= metrics.targetAmount && metrics.targetAmount > 0;
  const simDailyRequired = simTargetAchieved
    ? 0
    : metrics.daysRemaining > 0
    ? Math.ceil(simRemaining / metrics.daysRemaining)
    : simRemaining;
  const simTodaySaved = metrics.todayActualSavings + extraDep;
  const simProgressPct = metrics.targetAmount > 0 ? Math.min(100, (simBalance / metrics.targetAmount) * 100) : 0;

  // Build daily deposit map
  const depositByDate = new Map<string, number>();
  let totalDeposits = extraDep;
  let totalWithdrawals = 0;

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    if (tx.transaction_type === 'deposit') {
      totalDeposits += amt;
      depositByDate.set(tx.transaction_date, (depositByDate.get(tx.transaction_date) || 0) + amt);
    } else {
      totalWithdrawals += amt;
    }
  }
  if (extraDep > 0) {
    depositByDate.set(today, (depositByDate.get(today) || 0) + extraDep);
  }

  // Earliest active date
  const allDates = transactions.map((t) => t.transaction_date).sort();
  const startDate = allDates[0] || today;
  const msBetweenStartAndToday =
    new Date(today + 'T00:00:00').getTime() - new Date(startDate + 'T00:00:00').getTime();
  const daysElapsed = Math.max(1, Math.round(msBetweenStartAndToday / 86_400_000) + 1);

  // Recent 14-day & 30-day windows
  let last7Deposits = 0;
  let last14Deposits = 0;
  let activeDaysLast30 = 0;

  for (let i = 0; i < 30; i++) {
    const dStr = addDays(today, -i);
    const dayAmt = depositByDate.get(dStr) || 0;
    if (dayAmt > 0) {
      activeDaysLast30++;
      if (i < 7) last7Deposits += dayAmt;
      if (i < 14) last14Deposits += dayAmt;
    }
  }

  // Streak calculation (allow today to still be in progress without breaking yesterday's streak)
  let streakDays = 0;
  const hasTodayDeposit = (depositByDate.get(today) || 0) > 0;
  let cursor = hasTodayDeposit ? today : addDays(today, -1);
  while ((depositByDate.get(cursor) || 0) > 0) {
    streakDays++;
    cursor = addDays(cursor, -1);
    if (streakDays > 365) break;
  }

  // Longest streak across all deposit days
  const sortedDepositDates = Array.from(depositByDate.keys()).sort();
  let longestStreak = 0;
  let currentRun = 0;
  for (let i = 0; i < sortedDepositDates.length; i++) {
    if (i === 0) {
      currentRun = 1;
    } else {
      const prevPlus1 = addDays(sortedDepositDates[i - 1], 1);
      if (sortedDepositDates[i] === prevPlus1) {
        currentRun++;
      } else {
        currentRun = 1;
      }
    }
    if (currentRun > longestStreak) longestStreak = currentRun;
  }

  // ------------------------------------------------------------------
  // PILLAR 1: Savings Ability & Target Pace (35% = 210 pts)
  // ------------------------------------------------------------------
  const netSaved = Math.max(0, totalDeposits - totalWithdrawals + (Number(goal.opening_balance) || 0));
  const savingsAbilityPerDay = Math.round(netSaved / daysElapsed);
  const recentWindowDays = Math.min(daysElapsed, 14);
  const recentAvgPerDay = last14Deposits / recentWindowDays;
  const effectiveAbilityPerDay = Math.round(savingsAbilityPerDay * 0.65 + recentAvgPerDay * 0.35);

  const requiredPacePerDay = Math.max(1, simDailyRequired || metrics.todayPlannedSavings || 1);
  const paceRatio = simTargetAchieved
    ? 1.5
    : Math.round((Math.max(effectiveAbilityPerDay, savingsAbilityPerDay) / requiredPacePerDay) * 100) / 100;

  let abilityPoints = 0;
  if (simTargetAchieved) {
    abilityPoints = 210;
  } else {
    // Score pace smoothly: paceRatio >= 1.2 => 210, 1.0 => 185, 0.7 => 140, 0.4 => 95
    const paceComponent = clamp(paceRatio / 1.15, 0, 1) * 165;
    const todayCompletionRatio =
      metrics.todayPlannedSavings > 0 ? clamp(simTodaySaved / metrics.todayPlannedSavings, 0, 1.2) : 1;
    const todayComponent = clamp(todayCompletionRatio, 0, 1) * 45;
    abilityPoints = Math.round(clamp(paceComponent + todayComponent, 20, 210));
  }

  // ------------------------------------------------------------------
  // PILLAR 2: Consistency & Deposit Streak (25% = 150 pts)
  // ------------------------------------------------------------------
  const activeRatio = activeDaysLast30 / Math.min(30, daysElapsed);
  const consistencyBase = clamp(activeRatio, 0, 1) * 75;
  const streakBonus = clamp(streakDays / 10, 0, 1) * 45;
  const recent7DaysFactor =
    last7Deposits >= requiredPacePerDay * 5
      ? 30
      : clamp(last7Deposits / Math.max(1, requiredPacePerDay * 5), 0, 1) * 30;
  const consistencyPoints = Math.round(clamp(consistencyBase + streakBonus + recent7DaysFactor, 15, 150));

  // ------------------------------------------------------------------
  // PILLAR 3: Capital Build & Milestone Progress (20% = 120 pts)
  // ------------------------------------------------------------------
  const progressComponent = clamp(simProgressPct / 100, 0, 1) * 95;
  const milestonesCleared = [10000, 25000, 50000, 75000, 100000, 115000, 130000].filter(
    (m) => simBalance >= m
  ).length;
  const milestoneBonus = (milestonesCleared / 7) * 25;
  const progressPoints = Math.round(clamp(progressComponent + milestoneBonus, 10, 120));

  // ------------------------------------------------------------------
  // PILLAR 4: Retention & Withdrawal Discipline (10% = 60 pts)
  // ------------------------------------------------------------------
  const grossInflow = Math.max(1, totalDeposits + (Number(goal.opening_balance) || 0));
  const withdrawalRatio = totalWithdrawals / grossInflow;
  const disciplinePoints = Math.round(clamp((1 - withdrawalRatio * 1.4) * 60, 0, 60));

  // ------------------------------------------------------------------
  // PILLAR 5: Liquidity & Book Recovery Health (10% = 60 pts)
  // ------------------------------------------------------------------
  const cashLiquidityRatio = simBalance > 0 ? clamp(simCashInHand / simBalance, 0, 1) : 1;
  const simOverdueAmount = Math.max(0, metrics.overdueBookAmount - extraRec);
  const overdueRatio = simBalance > 0 ? simOverdueAmount / simBalance : 0;

  let liquidityPoints = 60;
  if (simBalanceInBook > 0) {
    const liquidSubScore = clamp(cashLiquidityRatio / 0.85, 0.15, 1) * 42;
    const settledCount = bookEntries.filter((b) => b.status === 'settled').length;
    const overduePenalty = clamp(overdueRatio * 80, 0, 24);
    const trustBonus = Math.min(18, settledCount * 6 + (simOverdueAmount === 0 ? 12 : 4));
    liquidityPoints = Math.round(clamp(liquidSubScore + trustBonus - overduePenalty, 5, 60));
  }

  // Final SAVESCORE Range: 300 - 900
  const totalBonus = abilityPoints + consistencyPoints + progressPoints + disciplinePoints + liquidityPoints;
  const score = Math.round(clamp(300 + totalBonus, 300, 900));

  // Grade & Theme (Hunter 350 Tank 4-Color Palette: Gold, Tank Navy, Orange, Vermilion Red)
  let grade: SavingsScoreResult['grade'] = 'Needs Focus';
  let tagline = 'Boost consistency & daily savings to accelerate';
  let colorClass = 'text-[#D93829]';
  let badgeClass = 'bg-[#FFF1EF] text-[#D93829] border-[#D93829]/25';
  let accentHex = '#D93829';

  if (score >= 820) {
    grade = 'Prime Elite';
    tagline = 'Royal savings discipline — delivery ready pace!';
    colorClass = 'text-[#133B6B]';
    badgeClass = 'bg-[#FFC700] text-[#133B6B] border-[#FFC700]';
    accentHex = '#133B6B';
  } else if (score >= 750) {
    grade = 'Excellent';
    tagline = 'Strong SAVESCORE ability & clean cash liquidity';
    colorClass = 'text-[#133B6B]';
    badgeClass = 'bg-[#EDF2F9] text-[#133B6B] border-[#133B6B]/20';
    accentHex = '#133B6B';
  } else if (score >= 670) {
    grade = 'Good';
    tagline = 'Steady progress — keep daily deposits consistent';
    colorClass = 'text-[#0E2D54]';
    badgeClass = 'bg-[#FFF7D6] text-[#133B6B] border-[#FFC700]';
    accentHex = '#FFC700';
  } else if (score >= 560) {
    grade = 'Fair';
    tagline = 'Pace slightly below target — tighten streaks & recoveries';
    colorClass = 'text-[#E85D1A]';
    badgeClass = 'bg-[#FFF4EC] text-[#E85D1A] border-[#E85D1A]/25';
    accentHex = '#E85D1A';
  }

  const pillars: SavingsScorePillar[] = [
    {
      id: 'ability',
      label: 'Savings Ability & Pace',
      subLabel: `Avg ₹${savingsAbilityPerDay.toLocaleString('en-IN')}/day vs ₹${requiredPacePerDay.toLocaleString('en-IN')} needed`,
      weightPct: 35,
      earned: abilityPoints,
      maxPoints: 210,
      statusText: paceRatio >= 1 ? 'Ahead / On Target' : 'Needs Pace Push',
      rating: ratePillar(abilityPoints, 210),
    },
    {
      id: 'consistency',
      label: 'Consistency & Streak',
      subLabel: `${streakDays}d active streak · ${activeDaysLast30} saving days (30d)`,
      weightPct: 25,
      earned: consistencyPoints,
      maxPoints: 150,
      statusText: streakDays >= 5 ? 'Strong Habit' : 'Build Streak',
      rating: ratePillar(consistencyPoints, 150),
    },
    {
      id: 'progress',
      label: 'Capital & Milestones',
      subLabel: `${Math.round(simProgressPct)}% of Hunter 350 goal funded`,
      weightPct: 20,
      earned: progressPoints,
      maxPoints: 120,
      statusText: `${milestonesCleared}/7 Milestones`,
      rating: ratePillar(progressPoints, 120),
    },
    {
      id: 'discipline',
      label: 'Withdrawal Control',
      subLabel: `${Math.round(withdrawalRatio * 100)}% outflow of total deposits`,
      weightPct: 10,
      earned: disciplinePoints,
      maxPoints: 60,
      statusText: withdrawalRatio <= 0.05 ? 'Zero Leakage' : 'Monitor Outflows',
      rating: ratePillar(disciplinePoints, 60),
    },
    {
      id: 'liquidity',
      label: 'Cash vs Book Liquidity',
      subLabel: `${Math.round(cashLiquidityRatio * 100)}% liquid cash in hand`,
      weightPct: 10,
      earned: liquidityPoints,
      maxPoints: 60,
      statusText: simOverdueAmount > 0 ? 'Overdue in Book' : simBalanceInBook > 0 ? 'Book Active' : '100% Liquid',
      rating: ratePillar(liquidityPoints, 60),
    },
  ];

  // Actionable Improvement Tips
  const tips: SavingsScoreTip[] = [];
  if (!simTargetAchieved && simTodaySaved < metrics.todayPlannedSavings) {
    const neededNow = Math.max(0, metrics.todayPlannedSavings - simTodaySaved);
    tips.push({
      id: 'tip-today',
      title: `Save ₹${neededNow.toLocaleString('en-IN')} today`,
      description: 'Completing today’s target boosts both Pace Ability and Streak factors immediately.',
      estimatedBoost: Math.min(35, Math.max(8, Math.round((210 - abilityPoints) * 0.35 + 6))),
      priority: 'high',
    });
  }
  if (simOverdueAmount > 0) {
    tips.push({
      id: 'tip-overdue',
      title: `Recover ₹${simOverdueAmount.toLocaleString('en-IN')} overdue from Book`,
      description: 'Overdue receivables pull down your SAVESCORE Liquidity pillar — send a collection reminder.',
      estimatedBoost: Math.min(28, 60 - liquidityPoints + 8),
      priority: 'high',
    });
  } else if (simBalanceInBook > 0 && cashLiquidityRatio < 0.85) {
    tips.push({
      id: 'tip-book',
      title: `Bring Cash in Hand above 85%`,
      description: `₹${Math.round(simBalanceInBook).toLocaleString('en-IN')} is currently out in Book. Keep cash liquid before delivery.`,
      estimatedBoost: Math.max(6, 60 - liquidityPoints),
      priority: 'medium',
    });
  }
  if (streakDays < 7) {
    tips.push({
      id: 'tip-streak',
      title: `Hit a 7-day saving streak (${streakDays}/7)`,
      description: 'Daily micro-deposits even of ₹100–₹500 strengthen your SAVESCORE consistency.',
      estimatedBoost: Math.max(10, Math.round((7 - streakDays) * 4)),
      priority: 'medium',
    });
  }
  if (tips.length === 0) {
    tips.push({
      id: 'tip-keep',
      title: 'Maintain Prime Elite Discipline',
      description: 'Your Cash in Hand, Streak, and Pace are all in top tier. Stay consistent until delivery!',
      estimatedBoost: Math.max(0, 900 - score),
      priority: 'low',
    });
  }

  return {
    score,
    grade,
    tagline,
    colorClass,
    badgeClass,
    accentHex,
    pillars,
    streakDays,
    longestStreak,
    activeDaysLast30,
    savingsAbilityPerDay,
    requiredPacePerDay,
    paceRatio,
    cashLiquidityRatio,
    tips,
  };
}

