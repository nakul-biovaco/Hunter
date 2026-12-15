import {
  Transaction,
  SavingsGoal,
  CalculationMetrics,
  BookEntry,
  BikeBookingDetails,
  BookingMilestoneItem,
  PurchaseExpenditureSummary,
} from '../types';
import { addDaysToDateString, getTodayString, parseLocalDate } from './formatters';

/**
 * Calculates calendar days difference between fromDate and targetDate using local calendar midnights.
 */
export function calculateDaysRemaining(targetDateStr: string, fromDateStr?: string): number {
  const d1 = fromDateStr ? parseLocalDate(fromDateStr) : parseLocalDate(getTodayString());
  const d2 = parseLocalDate(targetDateStr);
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;

  const diffMs = d2.getTime() - d1.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Main calculation engine for Hunter Fund.
 * Reactively recalculates all KPIs from transactions, goal parameters, and Cash-in-Book receivables.
 */
export function calculateMetrics(
  goal: SavingsGoal,
  transactions: Transaction[],
  currentDateStr?: string,
  bookEntries: BookEntry[] = []
): CalculationMetrics {
  const today = currentDateStr || getTodayString();

  // 1. Calculate Ledger Totals
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let todayDeposits = 0;
  let todayWithdrawals = 0;

  for (const tx of transactions) {
    const amount = Number(tx.amount) || 0;
    if (tx.transaction_type === 'deposit') {
      totalDeposits += amount;
      if (tx.transaction_date === today) {
        todayDeposits += amount;
      }
    } else if (tx.transaction_type === 'withdrawal') {
      totalWithdrawals += amount;
      if (tx.transaction_date === today) {
        todayWithdrawals += amount;
      }
    }
  }

  // Current Net Balance = opening_balance + deposits - withdrawals
  const openingBalance = Number(goal.opening_balance) || 0;
  const currentBalance = openingBalance + totalDeposits - totalWithdrawals;
  const targetAmount = Number(goal.target_amount) || 0;

  // 2. Cash in Hand vs Balance in Book ("Paisa Bahar Diya / Kisse Kitne Lene Hain")
  let balanceInBook = 0;
  let totalRecoveredFromBook = 0;
  let overdueBookAmount = 0;
  let activeReceivablesCount = 0;

  for (const entry of bookEntries) {
    totalRecoveredFromBook += Number(entry.recovered_amount) || 0;
    if (entry.status === 'pending' || entry.status === 'partial') {
      const pending = Math.max(0, Number(entry.pending_amount) || 0);
      if (pending > 0) {
        balanceInBook += pending;
        activeReceivablesCount += 1;
        if (entry.due_date && entry.due_date < today) {
          overdueBookAmount += pending;
        }
      }
    }
  }

  const cashInHand = currentBalance - balanceInBook;
  const liquidPercentage =
    currentBalance > 0
      ? Math.min(100, Math.max(0, Math.round((cashInHand / currentBalance) * 1000) / 10))
      : 100;

  // Remaining Amount towards Net Savings Target
  const rawRemaining = targetAmount - currentBalance;
  const remainingAmount = Math.max(0, rawRemaining);
  const targetAchieved = currentBalance >= targetAmount && targetAmount > 0;

  // Progress percentage
  let progressPercentage = 0;
  if (targetAmount > 0) {
    progressPercentage = (currentBalance / targetAmount) * 100;
  }

  // Days Remaining (purely driven by goal.target_date vs today)
  const rawDaysRemaining = calculateDaysRemaining(goal.target_date, today);
  const daysRemaining = Math.max(0, rawDaysRemaining);
  const targetDatePassed = rawDaysRemaining <= 0;

  // Daily & Weekly Required Savings
  let dailyRequiredSavings = 0;
  let weeklyRequiredSavings = 0;

  if (targetAchieved) {
    dailyRequiredSavings = 0;
    weeklyRequiredSavings = 0;
  } else if (daysRemaining > 0) {
    dailyRequiredSavings = Math.ceil(remainingAmount / daysRemaining);
    weeklyRequiredSavings = Math.min(Math.ceil(remainingAmount), dailyRequiredSavings * 7);
  } else {
    // Target date has arrived or passed and target not achieved
    dailyRequiredSavings = Math.ceil(remainingAmount);
    weeklyRequiredSavings = Math.ceil(remainingAmount);
  }

  // Today's Actual Savings
  const todayActualSavings = todayDeposits - todayWithdrawals;

  // Today's Planned Savings matches the dynamic daily required savings
  const todayPlannedSavings = dailyRequiredSavings;

  // Daily Surplus / Deficit relative to daily required goal
  const dailySurplusDeficit = todayActualSavings - dailyRequiredSavings;

  // Projected Target Completion Date based on local calendar rate
  let projectedCompletionDate: string | null = null;
  let isPaceAhead = false;

  if (targetAchieved) {
    projectedCompletionDate = 'Achieved';
    isPaceAhead = true;
  } else if (transactions.length > 0) {
    const validTimes = transactions
      .map((t) => parseLocalDate(t.transaction_date).getTime())
      .filter((ms) => !isNaN(ms));
    const minDateMs = validTimes.length > 0 ? Math.min(...validTimes) : parseLocalDate(today).getTime();
    const todayMs = parseLocalDate(today).getTime();
    const daysActive = Math.max(1, Math.round((Math.max(todayMs, minDateMs) - minDateMs) / 86_400_000) + 1);

    const netSavings = totalDeposits - totalWithdrawals;
    const avgDailyRate = netSavings > 0 ? netSavings / daysActive : 0;

    if (avgDailyRate > 0) {
      const daysToComplete = Math.ceil(remainingAmount / avgDailyRate);
      projectedCompletionDate = addDaysToDateString(today, daysToComplete);

      if (rawDaysRemaining > 0 && daysToComplete <= rawDaysRemaining) {
        isPaceAhead = true;
      }
    } else {
      projectedCompletionDate = 'Pending Activity';
    }
  }

  return {
    currentBalance: Math.round(currentBalance * 100) / 100,
    cashInHand: Math.round(cashInHand * 100) / 100,
    balanceInBook: Math.round(balanceInBook * 100) / 100,
    totalRecoveredFromBook: Math.round(totalRecoveredFromBook * 100) / 100,
    overdueBookAmount: Math.round(overdueBookAmount * 100) / 100,
    activeReceivablesCount,
    liquidPercentage,
    targetAmount: Math.round(targetAmount * 100) / 100,
    remainingAmount: Math.round(remainingAmount * 100) / 100,
    progressPercentage: Math.min(100, Math.max(0, Math.round(progressPercentage * 10) / 10)),
    daysRemaining: Math.max(0, daysRemaining),
    dailyRequiredSavings: Math.ceil(dailyRequiredSavings),
    weeklyRequiredSavings: Math.ceil(weeklyRequiredSavings),
    totalDeposits: Math.round(totalDeposits * 100) / 100,
    totalWithdrawals: Math.round(totalWithdrawals * 100) / 100,
    todayPlannedSavings,
    todayActualSavings: Math.round(todayActualSavings * 100) / 100,
    dailySurplusDeficit: Math.round(dailySurplusDeficit * 100) / 100,
    projectedCompletionDate,
    targetAchieved,
    targetDatePassed,
    isPaceAhead,
  };
}

/**
 * Reducing-balance loan calculation engine
 */
export function calculateLoan(
  principal: number,
  annualRatePct: number,
  tenureMonths: number,
  processingFee: number = 0
) {
  if (principal <= 0 || tenureMonths <= 0) {
    return {
      emi: 0,
      totalInterest: 0,
      totalRepayment: 0,
      totalCostOfPurchase: 0,
      amortizationSchedule: [],
    };
  }

  const monthlyRate = annualRatePct / (12 * 100);

  let emi = 0;
  if (monthlyRate === 0) {
    emi = principal / tenureMonths;
  } else {
    emi =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
      (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  }

  const totalRepayment = emi * tenureMonths;
  const totalInterest = totalRepayment - principal;
  const totalCostOfPurchase = totalRepayment + processingFee;

  // Monthly amortization table preview
  const amortizationSchedule = [];
  let remainingPrincipal = principal;

  for (let month = 1; month <= tenureMonths; month++) {
    const interestPayment = remainingPrincipal * monthlyRate;
    const principalPayment = emi - interestPayment;
    remainingPrincipal = Math.max(0, remainingPrincipal - principalPayment);

    amortizationSchedule.push({
      month,
      emi: Math.round(emi),
      principalPayment: Math.round(principalPayment),
      interestPayment: Math.round(interestPayment),
      remainingPrincipal: Math.round(remainingPrincipal),
    });
  }

  return {
    emi: Math.round(emi),
    totalInterest: Math.round(totalInterest),
    totalRepayment: Math.round(totalRepayment),
    totalCostOfPurchase: Math.round(totalCostOfPurchase),
    amortizationSchedule,
  };
}

export const BIKE_EXPENDITURE_CATEGORIES = new Set<string>([
  'Bike Booking',
  'Bike Accessories',
  'Insurance',
  'RTO',
]);

/**
 * Calculates total expenditure already spent toward booking & bike purchase,
 * deduplicating ledger withdrawals vs linked booking milestones so ₹ is never double-counted.
 */
export function calculatePurchaseExpenditure(
  bookingDetails: BikeBookingDetails,
  bookingMilestones: BookingMilestoneItem[],
  transactions: Transaction[],
  loanPrincipal: number = 0,
  currentDateStr?: string
): PurchaseExpenditureSummary {
  const today = currentDateStr || getTodayString();
  const categoryTotals = new Map<string, number>();

  let ledgerBikeWithdrawals = 0;
  const ledgerBikeTxIds = new Set<string>();
  let hasLedgerBookingTx = false;

  for (const tx of transactions) {
    if (tx.transaction_type === 'withdrawal' && BIKE_EXPENDITURE_CATEGORIES.has(tx.category)) {
      const amt = Math.max(0, Number(tx.amount) || 0);
      ledgerBikeWithdrawals += amt;
      ledgerBikeTxIds.add(tx.id);
      if (tx.category === 'Bike Booking') hasLedgerBookingTx = true;
      categoryTotals.set(tx.category, (categoryTotals.get(tx.category) || 0) + amt);
    }
  }

  let directBookingSpend = 0;
  let upcomingScheduledAmount = 0;
  let hasCompletedTokenMilestone = false;

  for (const m of bookingMilestones) {
    const amt = Math.max(0, Number(m.amount) || 0);
    if (m.milestone_type === 'Token / Advance Booking' && m.status === 'completed') {
      hasCompletedTokenMilestone = true;
    }

    if (m.status === 'completed') {
      const alreadyCounted = Boolean(m.linked_transaction_id && ledgerBikeTxIds.has(m.linked_transaction_id));
      if (!alreadyCounted && amt > 0) {
        directBookingSpend += amt;
        categoryTotals.set(m.milestone_type, (categoryTotals.get(m.milestone_type) || 0) + amt);
      }
    } else if (amt > 0) {
      upcomingScheduledAmount += amt;
    }
  }

  // Fallback token spend from bookingDetails if booked with token > 0 and not yet represented in milestones/ledger
  const tokenFallback =
    bookingDetails.is_booked &&
    Number(bookingDetails.booking_amount_paid) > 0 &&
    !hasCompletedTokenMilestone &&
    !hasLedgerBookingTx
      ? Math.max(0, Number(bookingDetails.booking_amount_paid) || 0)
      : 0;

  if (tokenFallback > 0) {
    directBookingSpend += tokenFallback;
    categoryTotals.set('Token / Advance Booking', (categoryTotals.get('Token / Advance Booking') || 0) + tokenFallback);
  }

  const totalExpenditureTowardBooking = Math.round((ledgerBikeWithdrawals + directBookingSpend) * 100) / 100;
  const estimatedOnRoad = Math.max(0, Math.round((Number(bookingDetails.estimated_on_road) || 0) * 100) / 100);
  const remainingBeforeLoan = Math.max(0, Math.round((estimatedOnRoad - totalExpenditureTowardBooking) * 100) / 100);
  const cashNeededAtDelivery = Math.max(0, Math.round((remainingBeforeLoan - Math.max(0, loanPrincipal)) * 100) / 100);

  const daysSinceBooking =
    bookingDetails.is_booked && bookingDetails.booking_date
      ? Math.max(0, -calculateDaysRemaining(bookingDetails.booking_date, today))
      : 0;

  const daysToDelivery = bookingDetails.delivery_date
    ? Math.max(0, calculateDaysRemaining(bookingDetails.delivery_date, today))
    : 0;

  const totalLeadDaysBookingToDelivery =
    bookingDetails.booking_date && bookingDetails.delivery_date
      ? Math.max(0, calculateDaysRemaining(bookingDetails.delivery_date, bookingDetails.booking_date))
      : 0;

  const byCategory = Array.from(categoryTotals.entries())
    .map(([label, amount]) => ({ label, amount: Math.round(amount * 100) / 100 }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return {
    ledgerBikeWithdrawals: Math.round(ledgerBikeWithdrawals * 100) / 100,
    directBookingSpend: Math.round(directBookingSpend * 100) / 100,
    totalExpenditureTowardBooking,
    upcomingScheduledAmount: Math.round(upcomingScheduledAmount * 100) / 100,
    estimatedOnRoad,
    remainingBeforeLoan,
    cashNeededAtDelivery,
    daysSinceBooking,
    daysToDelivery,
    totalLeadDaysBookingToDelivery,
    byCategory,
  };
}
