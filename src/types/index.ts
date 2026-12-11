// Types for Hunter Fund Savings Tracker

export type TransactionType = 'deposit' | 'withdrawal';

export type DepositCategory =
  | 'Salary'
  | 'Business Income'
  | 'Scholarship'
  | 'Personal Contribution'
  | 'Other Income'
  | 'Daily Savings';

export type WithdrawalCategory =
  | 'Personal Expense'
  | 'Bike Booking'
  | 'Bike Accessories'
  | 'Insurance'
  | 'RTO'
  | 'Emergency'
  | 'Other';

export type TransactionCategory = DepositCategory | WithdrawalCategory;

export interface Transaction {
  id: string;
  user_id?: string;
  goal_id?: string;
  amount: number;
  transaction_type: TransactionType;
  category: TransactionCategory;
  transaction_date: string; // YYYY-MM-DD
  note?: string;
  created_at: string;
  updated_at?: string;
}

export type BookEntryStatus = 'pending' | 'partial' | 'settled' | 'written_off';
export type BookMoneyMode = 'Cash in Hand' | 'Bank / UPI';

export interface BookRepayment {
  id: string;
  amount: number;
  recovered_date: string; // YYYY-MM-DD
  mode: BookMoneyMode;
  note?: string;
  created_at: string;
}

export interface BookEntry {
  id: string;
  user_id?: string;
  person_name: string;
  phone?: string;
  payment_link?: string;
  reason?: string;
  principal_amount: number;
  recovered_amount: number;
  pending_amount: number;
  source_mode: BookMoneyMode;
  given_date: string; // YYYY-MM-DD
  due_date?: string; // YYYY-MM-DD
  status: BookEntryStatus;
  repayments: BookRepayment[];
  created_at: string;
  updated_at?: string;
}

export interface BookPaymentProfile {
  payeeName: string;
  upiId: string;
  defaultPaymentLink: string;
}

export interface VaultPinConfig {
  enabled: boolean;
  saltHex: string;
  hashHex: string;
  maskByDefault: boolean;
  failedAttempts: number;
  lockedUntilMs: number;
  updatedAt: string;
}

export interface SecurityAuditEvent {
  id: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface SavingsScorePillar {
  id: 'ability' | 'consistency' | 'progress' | 'discipline' | 'liquidity';
  label: string;
  subLabel: string;
  weightPct: number;
  earned: number;
  maxPoints: number;
  statusText: string;
  rating: 'excellent' | 'good' | 'fair' | 'poor';
}

export interface SavingsScoreTip {
  id: string;
  title: string;
  description: string;
  estimatedBoost: number;
  priority: 'high' | 'medium' | 'low';
}

export interface SavingsScoreResult {
  score: number; // 300 - 900
  grade: 'Prime Elite' | 'Excellent' | 'Good' | 'Fair' | 'Needs Focus';
  tagline: string;
  colorClass: string;
  badgeClass: string;
  accentHex: string;
  pillars: SavingsScorePillar[];
  streakDays: number;
  longestStreak: number;
  activeDaysLast30: number;
  savingsAbilityPerDay: number;
  requiredPacePerDay: number;
  paceRatio: number;
  cashLiquidityRatio: number;
  tips: SavingsScoreTip[];
}

export interface ScoreHistorySnapshot {
  date: string; // YYYY-MM-DD
  score: number;
}

export type GoalType = 'down_payment' | 'total_cash';

export interface SavingsGoal {
  id: string;
  user_id?: string;
  goal_name: string;
  target_amount: number;
  target_date: string; // YYYY-MM-DD
  goal_type: GoalType;
  opening_balance: number;
  bike_model: string;
  bike_variant: string;
  bike_colour: string;
  created_at?: string;
  updated_at?: string;
}

export interface Milestone {
  amount: number;
  label: string;
  description: string;
  iconName: string;
}

export interface MilestoneStatus extends Milestone {
  isAchieved: boolean;
  achievedDate?: string;
  progressPercent: number;
  remainingToMilestone: number;
}

export interface DaySavingsSummary {
  date: string; // YYYY-MM-DD
  plannedAmount: number;
  deposits: number;
  withdrawals: number;
  netSavings: number;
  status: 'achieved' | 'partial' | 'deficit' | 'zero' | 'future';
  transactions: Transaction[];
}

export interface AccessoryItem {
  id: string;
  name: string;
  price: number;
  isMandatory: boolean;
  selected: boolean;
  partNumber?: string;
}

export interface DealerQuote {
  id: string;
  user_id?: string;
  dealer_name: string;
  location: string;
  ex_showroom: number;
  rto: number;
  insurance: number;
  accessories: number;
  other_charges: number;
  on_road_price: number;
  booking_amount: number;
  notes?: string;
  is_preferred?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface LoanPlan {
  id: string;
  user_id?: string;
  principal: number;
  annual_interest_rate: number;
  tenure_months: number;
  processing_fee: number;
  emi: number;
  total_interest: number;
  total_repayment: number;
  total_cost_of_purchase: number;
  lender_name?: string;
  notes?: string;
  created_at?: string;
}

export type ChecklistStatus = 'pending' | 'in_progress' | 'completed';

export interface ChecklistItem {
  id: string;
  user_id?: string;
  task_name: string;
  category: 'Dealership & Finance' | 'Booking & Documentation' | 'PDI & Inspection' | 'Delivery & Handover' | 'Custom';
  status: ChecklistStatus;
  due_date?: string;
  notes?: string;
  order_index?: number;
  created_at?: string;
}

export interface CalculationMetrics {
  currentBalance: number;
  cashInHand: number;
  balanceInBook: number;
  totalRecoveredFromBook: number;
  overdueBookAmount: number;
  activeReceivablesCount: number;
  liquidPercentage: number;
  targetAmount: number;
  remainingAmount: number;
  progressPercentage: number;
  daysRemaining: number;
  dailyRequiredSavings: number;
  weeklyRequiredSavings: number;
  totalDeposits: number;
  totalWithdrawals: number;
  todayPlannedSavings: number;
  todayActualSavings: number;
  dailySurplusDeficit: number;
  projectedCompletionDate: string | null;
  targetAchieved: boolean;
  targetDatePassed: boolean;
  isPaceAhead: boolean;
}

export type ActivePage =
  | 'dashboard'
  | 'savings-score'
  | 'cash-book'
  | 'add-transaction'
  | 'transactions'
  | 'calendar'
  | 'analytics'
  | 'purchase-planner'
  | 'dealer-comparison'
  | 'loan-calculator'
  | 'checklist'
  | 'settings';
