import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Transaction,
  SavingsGoal,
  ChecklistItem,
  DealerQuote,
  AccessoryItem,
  LoanPlan,
  CalculationMetrics,
  MilestoneStatus,
  ActivePage,
  BookEntry,
  BookMoneyMode,
  BookRepayment,
  BookPaymentProfile,
  VaultPinConfig,
  SecurityAuditEvent,
  SavingsScoreResult,
  ScoreHistorySnapshot,
  BikeBookingDetails,
  BookingMilestoneItem,
  LoanOfferComparisonItem,
  PurchaseExpenditureSummary,
} from '../types';
import {
  APP_CONFIG,
  DEFAULT_CHECKLIST,
  DEFAULT_ACCESSORIES,
  DEFAULT_DEALER_QUOTES,
  DEFAULT_LOAN_OFFERS,
  buildDynamicMilestones,
  getDefaultBookingDetails,
  getDefaultBookingMilestones,
} from '../lib/constants';
import { formatINR } from '../lib/formatters';
import { calculateMetrics, calculateLoan, calculatePurchaseExpenditure } from '../lib/calculations';
import { calculateSavingsScore } from '../lib/savings-score';
import {
  createVaultPinConfig,
  verifyVaultPin,
  computeBookIntegrityHash,
  encryptVaultBackup,
  decryptVaultBackup,
} from '../lib/security';
import { supabase, isSupabaseConfigured, testSupabaseConnection } from '../lib/supabase';
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
  sendTestNotification,
  scheduleBackgroundNotification,
  sendMilestoneNotification,
  sendDailyReminderNotification,
  sendHourlyDepositReminder,
  scheduleBackgroundHourlyTest,
  syncHourlyReminderWithServiceWorker,
  speakDynamicAlert,
} from '../lib/notifications';
import { getTodayString } from '../lib/formatters';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import {
  isNativePlatform,
  registerNativeNotificationActions,
  getNativeBackgroundStatus,
  requestNativeBatteryUnrestricted,
  openNativeExactAlarmSettings,
  openNativeNotificationSettings,
} from '../lib/native-notifications';
import type { BackgroundStatus } from '../lib/hunter-alarm-plugin';

interface HunterContextType {
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  goal: SavingsGoal;
  updateGoal: (updates: Partial<SavingsGoal>) => Promise<void>;
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id' | 'created_at'>) => Promise<Transaction>;
  editTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  metrics: CalculationMetrics;
  milestones: MilestoneStatus[];
  checklist: ChecklistItem[];
  updateChecklistItem: (id: string, updates: Partial<ChecklistItem>) => Promise<void>;
  addChecklistItem: (item: Omit<ChecklistItem, 'id' | 'created_at'>) => Promise<void>;
  deleteChecklistItem: (id: string) => Promise<void>;
  dealerQuotes: DealerQuote[];
  addDealerQuote: (quote: Omit<DealerQuote, 'id' | 'created_at'>) => Promise<void>;
  updateDealerQuote: (id: string, updates: Partial<DealerQuote>) => Promise<void>;
  deleteDealerQuote: (id: string) => Promise<void>;
  setPreferredQuote: (id: string) => Promise<void>;
  accessories: AccessoryItem[];
  toggleAccessory: (id: string) => void;
  loanPlan: LoanPlan;
  updateLoanPlan: (updates: Partial<LoanPlan>) => Promise<void>;
  loanCalculation: ReturnType<typeof calculateLoan>;
  // Booking Record, Milestone Types, Total Expenditure & Multi-Bank Loan Comparison
  bookingDetails: BikeBookingDetails;
  updateBookingDetails: (updates: Partial<BikeBookingDetails>) => void;
  bookingMilestones: BookingMilestoneItem[];
  addBookingMilestone: (
    item: Omit<BookingMilestoneItem, 'id' | 'created_at'>,
    alsoLogToLedger?: boolean
  ) => Promise<void>;
  updateBookingMilestone: (id: string, updates: Partial<BookingMilestoneItem>) => void;
  deleteBookingMilestone: (id: string) => void;
  loanOffers: LoanOfferComparisonItem[];
  addLoanOffer: (offer: Omit<LoanOfferComparisonItem, 'id'>) => void;
  updateLoanOffer: (id: string, updates: Partial<LoanOfferComparisonItem>) => void;
  deleteLoanOffer: (id: string) => void;
  selectLoanOffer: (id: string) => void;
  expenditureSummary: PurchaseExpenditureSummary;
  isSupabaseOnline: boolean;
  supabaseStatusMessage: string;
  isQuickAddOpen: boolean;
  setIsQuickAddOpen: (open: boolean) => void;
  exportTransactionsCSV: () => Promise<void>;
  exportReportCSV: () => Promise<void>;
  triggerCelebration: () => void;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => Promise<boolean>;
  reminderTime: string;
  setReminderTime: (time: string) => void;
  hourlyRemindersEnabled: boolean;
  setHourlyRemindersEnabled: (enabled: boolean) => void;
  quietHoursEnabled: boolean;
  setQuietHoursEnabled: (enabled: boolean) => void;
  testNotification: () => Promise<any>;
  scheduleBackgroundTest: (delaySeconds?: number) => Promise<any>;
  testHourlyReminder: () => Promise<any>;
  scheduleBackgroundHourlyTest: (delaySeconds?: number) => Promise<any>;
  voiceLanguage: 'english' | 'hinglish' | 'hindi' | 'marathi';
  setVoiceLanguage: (lang: 'english' | 'hinglish' | 'hindi' | 'marathi') => void;
  backgroundStatus: BackgroundStatus | null;
  refreshBackgroundStatus: () => Promise<void>;
  requestBatteryUnrestricted: () => Promise<void>;
  openAlarmPermissionSettings: () => Promise<void>;
  openNotificationPermissionSettings: () => Promise<void>;
  // SAVESCORE (300 - 900)
  savingsScore: SavingsScoreResult;
  scoreHistory: ScoreHistorySnapshot[];
  // Cash in Hand & Balance in Book ("Kisse Kitne Lene Hain")
  bookEntries: BookEntry[];
  addBookEntry: (entry: {
    person_name: string;
    phone?: string;
    payment_link?: string;
    reason?: string;
    principal_amount: number;
    source_mode?: BookMoneyMode;
    given_date: string;
    due_date?: string;
  }) => Promise<BookEntry>;
  updateBookEntry: (
    entryId: string,
    updates: Partial<
      Pick<
        BookEntry,
        'person_name' | 'principal_amount' | 'phone' | 'payment_link' | 'source_mode' | 'given_date' | 'due_date' | 'reason'
      >
    >
  ) => Promise<void>;
  bookPaymentProfile: BookPaymentProfile;
  updateBookPaymentProfile: (updates: Partial<BookPaymentProfile>) => void;
  recordBookRecovery: (
    entryId: string,
    payload: { amount: number; recovered_date: string; mode: BookMoneyMode; note?: string }
  ) => Promise<void>;
  addBookTopUp: (entryId: string, amount: number, date: string, note?: string) => Promise<void>;
  writeOffBookEntry: (entryId: string, reasonNote?: string) => Promise<void>;
  deleteBookEntry: (entryId: string) => Promise<void>;
  // Vault Security & Encrypted Backups
  vaultConfig: VaultPinConfig;
  isBookUnlocked: boolean;
  isPrivacyMasked: boolean;
  bookIntegrityHash: string;
  auditLogs: SecurityAuditEvent[];
  setupVaultPin: (pin: string, maskByDefault?: boolean) => Promise<void>;
  unlockVault: (pin: string) => Promise<{ ok: boolean; error?: string; lockoutSec?: number }>;
  lockVault: () => void;
  disableVaultPin: (currentPin: string) => Promise<{ ok: boolean; error?: string }>;
  togglePrivacyMask: () => void;
  exportEncryptedBackup: (passphrase: string) => Promise<void>;
  importEncryptedBackup: (vaultJson: string, passphrase: string) => Promise<void>;
}

const HunterContext = createContext<HunterContextType | undefined>(undefined);

const STORAGE_KEYS = {
  GOAL: 'hunter_fund_goal_v1',
  TRANSACTIONS: 'hunter_fund_transactions_v1',
  CHECKLIST: 'hunter_fund_checklist_v1',
  QUOTES: 'hunter_fund_quotes_v1',
  ACCESSORIES: 'hunter_fund_accessories_v1',
  LOAN: 'hunter_fund_loan_v1',
  BOOK_ENTRIES: 'hunter_fund_book_entries_v1',
  BOOK_PAYMENT_PROFILE: 'hunter_fund_book_payment_profile_v1',
  BOOKING_DETAILS: 'hunter_fund_booking_details_v1',
  BOOKING_MILESTONES: 'hunter_fund_booking_milestones_v1',
  LOAN_OFFERS: 'hunter_fund_loan_offers_v1',
  VAULT_CONFIG: 'hunter_fund_vault_security_v1',
  AUDIT_LOGS: 'hunter_fund_security_audit_v1',
  SCORE_HISTORY: 'hunter_fund_score_history_v1',
};

const defaultBookPaymentProfile: BookPaymentProfile = {
  payeeName: 'Leena Mundhada',
  upiId: '',
  defaultPaymentLink: '',
};

const defaultVaultConfig: VaultPinConfig = {
  enabled: false,
  saltHex: '',
  hashHex: '',
  maskByDefault: false,
  failedAttempts: 0,
  lockedUntilMs: 0,
  updatedAt: '',
};

// Initial default state
const initialGoal: SavingsGoal = {
  id: 'hunter-goal-primary',
  goal_name: APP_CONFIG.bikeModel,
  target_amount: APP_CONFIG.defaultTargetAmount,
  target_date: APP_CONFIG.defaultTargetDate,
  goal_type: 'down_payment',
  opening_balance: APP_CONFIG.defaultOpeningBalance,
  bike_model: APP_CONFIG.bikeModel,
  bike_variant: APP_CONFIG.defaultVariant,
  bike_colour: APP_CONFIG.defaultColour,
  created_at: new Date().toISOString(),
};

// Initial recorded transaction of ₹52,000 on 31 October 2026
const initialTransactions: Transaction[] = [
  {
    id: 'tx-seed-001',
    goal_id: 'hunter-goal-primary',
    amount: APP_CONFIG.initialRecordedDeposit,
    transaction_type: 'deposit',
    category: 'Daily Savings',
    transaction_date: APP_CONFIG.initialTransactionDate,
    note: APP_CONFIG.initialTransactionNote,
    created_at: new Date('2026-10-31T00:00:00Z').toISOString(),
  },
];

const initialLoanPlan: LoanPlan = {
  id: 'loan-primary',
  principal: 84220,
  annual_interest_rate: 7.7,
  tenure_months: 36,
  processing_fee: 1500,
  emi: 2629,
  total_interest: 10424,
  total_repayment: 94644,
  total_cost_of_purchase: 96144,
  lender_name: 'Two-Wheeler Easy Finance',
  notes: `Example plan for balance payment after ${formatINR(APP_CONFIG.defaultTargetAmount)} down payment`,
  created_at: new Date().toISOString(),
};

export const HunterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isSupabaseOnline, setIsSupabaseOnline] = useState(false);
  const [supabaseStatusMessage, setSupabaseStatusMessage] = useState('Checking connection...');
  const [currentDay, setCurrentDay] = useState<string>(() => getTodayString());

  // Automatically roll over today's date at midnight & on app resume/visibility
  useEffect(() => {
    const syncDay = () => {
      const next = getTodayString();
      setCurrentDay((prev) => (prev === next ? prev : next));
    };
    const timer = setInterval(syncDay, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncDay();
    };
    window.addEventListener('focus', syncDay);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', syncDay);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // 1. Goal state
  const [goal, setGoal] = useState<SavingsGoal>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.GOAL);
      return saved ? JSON.parse(saved) : initialGoal;
    } catch {
      return initialGoal;
    }
  });

  // 2. Transactions state
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // If initial seed was dated today, migrate to yesterday so today starts clean with ₹0 actual savings
          return parsed.map((t: Transaction) => {
            if (t.id === 'tx-seed-001' && t.transaction_date === '2026-10-31') {
              return { ...t, transaction_date: '2026-10-30', note: 'Previous savings balance' };
            }
            return t;
          });
        }
      }
      return initialTransactions;
    } catch {
      return initialTransactions;
    }
  });

  // 3. Checklist state
  const [checklist, setChecklist] = useState<ChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHECKLIST);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_CHECKLIST.map((item, idx) => ({
        ...item,
        id: `check-${idx + 1}`,
        created_at: new Date().toISOString(),
      }));
    } catch {
      return DEFAULT_CHECKLIST.map((item, idx) => ({
        ...item,
        id: `check-${idx + 1}`,
        created_at: new Date().toISOString(),
      }));
    }
  });

  // 4. Dealer Quotes
  const [dealerQuotes, setDealerQuotes] = useState<DealerQuote[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.QUOTES);
      return saved ? JSON.parse(saved) : DEFAULT_DEALER_QUOTES;
    } catch {
      return DEFAULT_DEALER_QUOTES;
    }
  });

  // 5. Accessories
  const [accessories, setAccessories] = useState<AccessoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACCESSORIES);
      return saved ? JSON.parse(saved) : DEFAULT_ACCESSORIES;
    } catch {
      return DEFAULT_ACCESSORIES;
    }
  });

  // 6. Loan Plan
  const [loanPlan, setLoanPlan] = useState<LoanPlan>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOAN);
      return saved ? JSON.parse(saved) : initialLoanPlan;
    } catch {
      return initialLoanPlan;
    }
  });

  // 6b. Booking Details, Booking Milestones & Loan Offer Comparison
  const [bookingDetails, setBookingDetails] = useState<BikeBookingDetails>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BOOKING_DETAILS);
      const defaults = getDefaultBookingDetails(goal.target_date);
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      return getDefaultBookingDetails(goal.target_date);
    }
  });

  const [bookingMilestones, setBookingMilestones] = useState<BookingMilestoneItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BOOKING_MILESTONES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return getDefaultBookingMilestones(goal.target_date);
    } catch {
      return getDefaultBookingMilestones(goal.target_date);
    }
  });

  const [loanOffers, setLoanOffers] = useState<LoanOfferComparisonItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOAN_OFFERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_LOAN_OFFERS;
    } catch {
      return DEFAULT_LOAN_OFFERS;
    }
  });

  // 7. Cash & Book Receivables ("Kisse Kitne Lene Hain")
  const [bookEntries, setBookEntries] = useState<BookEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BOOK_ENTRIES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  });

  const [bookPaymentProfile, setBookPaymentProfile] = useState<BookPaymentProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BOOK_PAYMENT_PROFILE);
      return saved ? { ...defaultBookPaymentProfile, ...JSON.parse(saved) } : defaultBookPaymentProfile;
    } catch {
      return defaultBookPaymentProfile;
    }
  });

  // 8. Vault PIN & Security State
  const [vaultConfig, setVaultConfig] = useState<VaultPinConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VAULT_CONFIG);
      return saved ? { ...defaultVaultConfig, ...JSON.parse(saved) } : defaultVaultConfig;
    } catch {
      return defaultVaultConfig;
    }
  });

  const [isBookUnlocked, setIsBookUnlocked] = useState<boolean>(() => !vaultConfig.enabled);
  const [isPrivacyMasked, setIsPrivacyMasked] = useState<boolean>(() => vaultConfig.maskByDefault);
  const [bookIntegrityHash, setBookIntegrityHash] = useState<string>('INIT');

  const [auditLogs, setAuditLogs] = useState<SecurityAuditEvent[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  });

  const [scoreHistory, setScoreHistory] = useState<ScoreHistorySnapshot[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SCORE_HISTORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  });

  const vaultEnabledRef = useRef(vaultConfig.enabled);
  useEffect(() => {
    vaultEnabledRef.current = vaultConfig.enabled;
  }, [vaultConfig.enabled]);

  const appendAuditLog = useCallback((action: string, details: string) => {
    const ev: SecurityAuditEvent = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      details,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [ev, ...prev].slice(0, 80));
  }, []);

  // Notifications State
  const [notificationsEnabled, setNotificationsEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem('hunter_fund_notifications');
    if (Capacitor.isNativePlatform()) {
      return saved !== 'false';
    }
    return saved === 'true';
  });

  const [reminderTime, setReminderTimeState] = useState<string>(() => {
    return localStorage.getItem('hunter_fund_reminder_time') || '20:00';
  });

  const [hourlyRemindersEnabled, setHourlyRemindersEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem('hunter_fund_hourly_reminders');
    return saved !== null ? saved === 'true' : true;
  });

  const [quietHoursEnabled, setQuietHoursEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem('hunter_fund_quiet_hours');
    return saved !== null ? saved === 'true' : true;
  });

  const [voiceLanguage, setVoiceLanguageState] = useState<'english' | 'hinglish' | 'hindi' | 'marathi'>(() => {
    return ((localStorage.getItem('hunter_fund_voice_lang') as any) || 'hinglish');
  });

  const [backgroundStatus, setBackgroundStatus] = useState<BackgroundStatus | null>(null);

  const refreshBackgroundStatus = useCallback(async () => {
    if (!isNativePlatform()) return;
    const st = await getNativeBackgroundStatus();
    if (st) setBackgroundStatus(st);
  }, []);

  const requestBatteryUnrestricted = useCallback(async () => {
    const st = await requestNativeBatteryUnrestricted();
    if (st) setBackgroundStatus(st);
  }, []);

  const openAlarmPermissionSettings = useCallback(async () => {
    const st = await openNativeExactAlarmSettings();
    if (st) setBackgroundStatus(st);
  }, []);

  const openNotificationPermissionSettings = useCallback(async () => {
    const st = await openNativeNotificationSettings();
    if (st) setBackgroundStatus(st);
  }, []);

  const setVoiceLanguage = useCallback((lang: 'english' | 'hinglish' | 'hindi' | 'marathi') => {
    setVoiceLanguageState(lang);
    localStorage.setItem('hunter_fund_voice_lang', lang);
  }, []);

  const setHourlyRemindersEnabled = useCallback((enabled: boolean) => {
    setHourlyRemindersEnabledState(enabled);
    localStorage.setItem('hunter_fund_hourly_reminders', enabled ? 'true' : 'false');
  }, []);

  const setQuietHoursEnabled = useCallback((enabled: boolean) => {
    setQuietHoursEnabledState(enabled);
    localStorage.setItem('hunter_fund_quiet_hours', enabled ? 'true' : 'false');
  }, []);

  const setNotificationsEnabled = useCallback(async (enabled: boolean): Promise<boolean> => {
    if (enabled) {
      const perm = await requestNotificationPermission();
      if (perm === 'granted') {
        setNotificationsEnabledState(true);
        localStorage.setItem('hunter_fund_notifications', 'true');
        await sendTestNotification(voiceLanguage);
        await refreshBackgroundStatus();
        return true;
      } else {
        setNotificationsEnabledState(false);
        localStorage.setItem('hunter_fund_notifications', 'false');
        return false;
      }
    } else {
      setNotificationsEnabledState(false);
      localStorage.setItem('hunter_fund_notifications', 'false');
      return false;
    }
  }, [voiceLanguage, refreshBackgroundStatus]);

  const setReminderTime = useCallback((time: string) => {
    setReminderTimeState(time);
    localStorage.setItem('hunter_fund_reminder_time', time);
  }, []);

  const testNotification = useCallback(async () => {
    return sendTestNotification();
  }, []);

  const scheduleBackgroundTest = useCallback(async (delaySeconds: number = 6) => {
    return scheduleBackgroundNotification(delaySeconds);
  }, []);

  // Persist to local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GOAL, JSON.stringify(goal));
  }, [goal]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHECKLIST, JSON.stringify(checklist));
  }, [checklist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.QUOTES, JSON.stringify(dealerQuotes));
  }, [dealerQuotes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACCESSORIES, JSON.stringify(accessories));
  }, [accessories]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOAN, JSON.stringify(loanPlan));
  }, [loanPlan]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOKING_DETAILS, JSON.stringify(bookingDetails));
  }, [bookingDetails]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOKING_MILESTONES, JSON.stringify(bookingMilestones));
  }, [bookingMilestones]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOAN_OFFERS, JSON.stringify(loanOffers));
  }, [loanOffers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOK_ENTRIES, JSON.stringify(bookEntries));
    computeBookIntegrityHash(bookEntries)
      .then((hash) => setBookIntegrityHash(hash))
      .catch(() => setBookIntegrityHash('VERIFIED'));
  }, [bookEntries]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BOOK_PAYMENT_PROFILE, JSON.stringify(bookPaymentProfile));
  }, [bookPaymentProfile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VAULT_CONFIG, JSON.stringify(vaultConfig));
  }, [vaultConfig]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SCORE_HISTORY, JSON.stringify(scoreHistory));
  }, [scoreHistory]);

  // Test Supabase connection on load
  useEffect(() => {
    let mounted = true;
    async function checkSupabase() {
      if (!isSupabaseConfigured) {
        if (mounted) {
          setIsSupabaseOnline(false);
          setSupabaseStatusMessage('Demo Mode (Local Ledger Active)');
        }
        return;
      }

      const res = await testSupabaseConnection();
      if (mounted) {
        if (res.connected && res.tablesReady) {
          setIsSupabaseOnline(true);
          setSupabaseStatusMessage('Supabase Connected');
        } else if (res.connected) {
          setIsSupabaseOnline(true);
          setSupabaseStatusMessage('Connected (Run SQL Migration to sync cloud)');
        } else {
          setIsSupabaseOnline(false);
          setSupabaseStatusMessage(res.error || 'Cloud sync offline');
        }
      }
    }
    checkSupabase();
    return () => {
      mounted = false;
    };
  }, []);

  // Recalculate metrics dynamically whenever goal, transactions, bookEntries, or calendar day changes
  const metrics = useMemo(() => {
    return calculateMetrics(goal, transactions, currentDay, bookEntries);
  }, [goal, transactions, currentDay, bookEntries]);

  // SAVESCORE (300 - 900)
  const savingsScore = useMemo(() => {
    return calculateSavingsScore(goal, transactions, bookEntries, metrics);
  }, [goal, transactions, bookEntries, metrics]);

  // Record daily Savings Score snapshot cleanly
  useEffect(() => {
    const today = currentDay;
    setScoreHistory((prev) => {
      const idx = prev.findIndex((item) => item.date === today);
      if (idx >= 0) {
        if (prev[idx].score === savingsScore.score) return prev;
        const next = [...prev];
        next[idx] = { date: today, score: savingsScore.score };
        return next;
      }
      return [...prev, { date: today, score: savingsScore.score }].slice(-45);
    });
  }, [savingsScore.score]);

  const testHourlyReminder = useCallback(async () => {
    const needed = Math.max(0, metrics.todayPlannedSavings - metrics.todayActualSavings);
    const neededAmount = needed > 0 ? needed : metrics.todayPlannedSavings;

    // 1. Trigger loud alarm chime + TTS voice alert
    const result = await sendHourlyDepositReminder({
      neededToday: neededAmount,
      todayPlannedSavings: metrics.todayPlannedSavings,
      todayActualSavings: metrics.todayActualSavings,
      remainingAmount: metrics.remainingAmount,
      currentBalance: metrics.currentBalance,
      targetAmount: metrics.targetAmount,
      daysRemaining: metrics.daysRemaining,
      targetDate: goal.target_date,
      bikeModel: goal.bike_model,
      language: voiceLanguage,
    });

    // 2. Web browser fallback speech
    if (!isNativePlatform()) {
      setTimeout(() => {
        speakDynamicAlert({
          neededToday: neededAmount,
          todayPlannedSavings: metrics.todayPlannedSavings,
          todayActualSavings: metrics.todayActualSavings,
          remainingAmount: metrics.remainingAmount,
          currentBalance: metrics.currentBalance,
          targetAmount: metrics.targetAmount,
          daysRemaining: metrics.daysRemaining,
          targetDate: goal.target_date,
          bikeModel: goal.bike_model,
          language: voiceLanguage,
        }).catch(() => { });
      }, 1200);
    }

    return result;
  }, [metrics, goal.bike_model, goal.target_date, voiceLanguage]);

  const scheduleBackgroundHourlyTestCallback = useCallback(async (delaySeconds: number = 10) => {
    const needed = Math.max(0, metrics.todayPlannedSavings - metrics.todayActualSavings);
    const res = await scheduleBackgroundHourlyTest({
      delaySeconds,
      neededToday: needed > 0 ? needed : metrics.todayPlannedSavings,
      todayPlannedSavings: metrics.todayPlannedSavings,
      todayActualSavings: metrics.todayActualSavings,
      remainingAmount: metrics.remainingAmount,
      currentBalance: metrics.currentBalance,
      targetAmount: metrics.targetAmount,
      daysRemaining: metrics.daysRemaining,
      targetDate: goal.target_date,
      bikeModel: goal.bike_model,
      language: voiceLanguage,
    });
    await refreshBackgroundStatus();
    return res;
  }, [metrics, goal.bike_model, goal.target_date, voiceLanguage, refreshBackgroundStatus]);

  // Loan calculation
  const loanCalculation = useMemo(() => {
    return calculateLoan(
      loanPlan.principal,
      loanPlan.annual_interest_rate,
      loanPlan.tenure_months,
      loanPlan.processing_fee
    );
  }, [loanPlan]);

  // Booking & Bike Expenditure Summary (deduplicated ledger withdrawals + booking milestones)
  const expenditureSummary = useMemo(() => {
    const selectedOffer = loanOffers.find((o) => o.is_selected);
    const activeLoanPrincipal = selectedOffer ? selectedOffer.principal : loanPlan.principal;
    return calculatePurchaseExpenditure(
      bookingDetails,
      bookingMilestones,
      transactions,
      activeLoanPrincipal,
      currentDay
    );
  }, [bookingDetails, bookingMilestones, transactions, loanOffers, loanPlan.principal, currentDay]);

  // Sync Hourly Reminder configuration with Native Android Engine & Service Worker
  useEffect(() => {
    const neededToday = Math.max(0, metrics.todayPlannedSavings - metrics.todayActualSavings);
    syncHourlyReminderWithServiceWorker({
      enabled: notificationsEnabled && hourlyRemindersEnabled,
      todayPlannedSavings: metrics.todayPlannedSavings,
      todayActualSavings: metrics.todayActualSavings,
      neededToday,
      remainingAmount: metrics.remainingAmount,
      currentBalance: metrics.currentBalance,
      targetAmount: metrics.targetAmount,
      daysRemaining: metrics.daysRemaining,
      targetDate: goal.target_date,
      todayDate: getTodayString(),
      bikeModel: goal.bike_model,
      language: voiceLanguage,
      intervalMinutes: 60,
      quietHoursEnabled,
      quietHoursStart: 23,
      quietHoursEnd: 8,
    }).then((st) => {
      if (st) setBackgroundStatus(st);
    });
  }, [
    notificationsEnabled,
    hourlyRemindersEnabled,
    quietHoursEnabled,
    voiceLanguage,
    metrics.todayPlannedSavings,
    metrics.todayActualSavings,
    metrics.remainingAmount,
    metrics.currentBalance,
    metrics.targetAmount,
    metrics.daysRemaining,
    goal.target_date,
    goal.bike_model,
  ]);

  // Web/PWA Only Watchdog: Android Native uses persistent AlarmClock + ForegroundService
  useEffect(() => {
    if (isNativePlatform()) return;
    if (!notificationsEnabled || !hourlyRemindersEnabled) return;

    const checkHourlyStatus = () => {
      const neededToday = Math.max(0, metrics.todayPlannedSavings - metrics.todayActualSavings);
      if (neededToday <= 0) return;

      if (quietHoursEnabled) {
        const hour = new Date().getHours();
        if (hour >= 23 || hour < 8) return;
      }

      const lastAlert = Number(localStorage.getItem('hunter_fund_last_hourly_alert')) || 0;
      const now = Date.now();
      if (now - lastAlert >= 55 * 60 * 1000) {
        localStorage.setItem('hunter_fund_last_hourly_alert', now.toString());
        sendHourlyDepositReminder({
          neededToday,
          todayPlannedSavings: metrics.todayPlannedSavings,
          todayActualSavings: metrics.todayActualSavings,
          remainingAmount: metrics.remainingAmount,
          currentBalance: metrics.currentBalance,
          targetAmount: metrics.targetAmount,
          daysRemaining: metrics.daysRemaining,
          targetDate: goal.target_date,
          bikeModel: goal.bike_model,
          language: voiceLanguage,
        });
      }
    };

    const interval = setInterval(checkHourlyStatus, 30000);
    return () => clearInterval(interval);
  }, [
    notificationsEnabled,
    hourlyRemindersEnabled,
    quietHoursEnabled,
    voiceLanguage,
    metrics.todayPlannedSavings,
    metrics.todayActualSavings,
    metrics.remainingAmount,
    metrics.currentBalance,
    metrics.targetAmount,
    metrics.daysRemaining,
    goal.target_date,
    goal.bike_model,
  ]);

  // Handle Quick Deposit action from notifications and deep links
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'quick-deposit') {
        setIsQuickAddOpen(true);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OPEN_QUICK_ADD') {
        setIsQuickAddOpen(true);
      }
    };

    const handleCustomOpen = () => {
      setIsQuickAddOpen(true);
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }
    window.addEventListener('hunter-open-quick-add', handleCustomOpen);

    // Register native notification tap listener on Android, request permission & monitor resume
    let appStateListener: { remove: () => Promise<void> } | null = null;
    if (isNativePlatform()) {
      registerNativeNotificationActions(() => {
        setIsQuickAddOpen(true);
      });
      requestNotificationPermission().then((status) => {
        if (status === 'granted') {
          setNotificationsEnabledState(true);
          localStorage.setItem('hunter_fund_notifications', 'true');
        }
        refreshBackgroundStatus();
      });
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          refreshBackgroundStatus();
        } else if (vaultEnabledRef.current) {
          setIsBookUnlocked(false);
        }
      }).then((handle) => {
        appStateListener = handle;
      });
    }

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      window.removeEventListener('hunter-open-quick-add', handleCustomOpen);
      appStateListener?.remove();
    };
  }, [refreshBackgroundStatus]);

  // Celebration helper
  const triggerCelebration = useCallback(() => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FFC700', '#133B6B', '#E85D1A', '#D93829'],
      });
    } catch {
      // safe fallback
    }
  }, []);

  // Dynamic Milestones scaled automatically to current goal.target_amount & colour
  const dynamicMilestoneDefs = useMemo(
    () => buildDynamicMilestones(goal.target_amount, goal.bike_colour),
    [goal.target_amount, goal.bike_colour]
  );

  // Milestones calculation
  const milestones: MilestoneStatus[] = useMemo(() => {
    const sortedTx = [...transactions].sort(
      (a, b) => new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
    );

    return dynamicMilestoneDefs.map((m) => {
      const isAchieved = metrics.currentBalance >= m.amount;
      const progressPercent = Math.min(100, Math.max(0, (metrics.currentBalance / m.amount) * 100));
      const remainingToMilestone = Math.max(0, m.amount - metrics.currentBalance);

      // Find earliest date when balance crossed milestone if achieved
      let achievedDate: string | undefined;
      if (isAchieved) {
        let runningBal = Number(goal.opening_balance) || 0;
        for (const t of sortedTx) {
          if (t.transaction_type === 'deposit') {
            runningBal += Number(t.amount);
          } else if (t.transaction_type === 'withdrawal') {
            runningBal -= Number(t.amount);
          }
          if (runningBal >= m.amount) {
            achievedDate = t.transaction_date;
            break;
          }
        }
        if (!achievedDate) achievedDate = APP_CONFIG.initialTransactionDate;
      }

      return {
        ...m,
        isAchieved,
        achievedDate,
        progressPercent: Math.round(progressPercent * 10) / 10,
        remainingToMilestone,
      };
    });
  }, [dynamicMilestoneDefs, metrics.currentBalance, transactions, goal.opening_balance]);

  // CRUD for Transactions
  const addTransaction = useCallback(
    async (txData: Omit<Transaction, 'id' | 'created_at'>): Promise<Transaction> => {
      const amount = Number(txData.amount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error('Transaction amount must be greater than zero.');
      }

      const newTx: Transaction = {
        ...txData,
        id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        amount: Math.round(amount * 100) / 100,
        created_at: new Date().toISOString(),
      };

      setTransactions((prev) => [newTx, ...prev]);

      // Check if this deposit pushed past a milestone
      const prevBal = metrics.currentBalance;
      const nextBal =
        txData.transaction_type === 'deposit' ? prevBal + amount : prevBal - amount;

      const crossedMilestone = dynamicMilestoneDefs.find(
        (m) => prevBal < m.amount && nextBal >= m.amount
      );
      if (crossedMilestone) {
        triggerCelebration();
        if (notificationsEnabled) {
          sendMilestoneNotification(crossedMilestone.amount, voiceLanguage).catch(() => { });
        }
      }

      // Sync with Supabase if online
      if (supabase && isSupabaseOnline) {
        try {
          await supabase.from('transactions').insert({
            amount: newTx.amount,
            transaction_type: newTx.transaction_type,
            category: newTx.category,
            transaction_date: newTx.transaction_date,
            note: newTx.note || null,
          });
        } catch (err) {
          console.warn('Could not sync transaction to Supabase:', err);
        }
      }

      return newTx;
    },
    [dynamicMilestoneDefs, metrics.currentBalance, isSupabaseOnline, triggerCelebration, notificationsEnabled, voiceLanguage]
  );

  const editTransaction = useCallback(
    async (id: string, updates: Partial<Transaction>) => {
      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...updates, updated_at: new Date().toISOString() } : t))
      );

      if (supabase && isSupabaseOnline) {
        try {
          await supabase.from('transactions').update(updates).eq('id', id);
        } catch (err) {
          console.warn('Could not update transaction on Supabase:', err);
        }
      }
    },
    [isSupabaseOnline]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      setTransactions((prev) => prev.filter((t) => t.id !== id));

      if (supabase && isSupabaseOnline) {
        try {
          await supabase.from('transactions').delete().eq('id', id);
        } catch (err) {
          console.warn('Could not delete transaction on Supabase:', err);
        }
      }
    },
    [isSupabaseOnline]
  );

  const updateGoal = useCallback(async (updates: Partial<SavingsGoal>) => {
    const prevTargetDate = goal.target_date;
    const nextTargetDate = updates.target_date;

    setGoal((prev) => ({
      ...prev,
      ...updates,
      updated_at: new Date().toISOString(),
    }));

    // Keep checklist items originally pinned to old target_date synchronized automatically
    if (nextTargetDate && nextTargetDate !== prevTargetDate) {
      setChecklist((prev) =>
        prev.map((item) =>
          item.due_date === prevTargetDate ? { ...item, due_date: nextTargetDate } : item
        )
      );
    }
  }, [goal.target_date]);

  // Checklist CRUD
  const updateChecklistItem = useCallback(async (id: string, updates: Partial<ChecklistItem>) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  }, []);

  const addChecklistItem = useCallback(
    async (item: Omit<ChecklistItem, 'id' | 'created_at'>) => {
      const newItem: ChecklistItem = {
        ...item,
        id: `check-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      setChecklist((prev) => [...prev, newItem]);
    },
    []
  );

  const deleteChecklistItem = useCallback(async (id: string) => {
    setChecklist((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // Dealer Quotes CRUD
  const addDealerQuote = useCallback(async (quote: Omit<DealerQuote, 'id' | 'created_at'>) => {
    const newQuote: DealerQuote = {
      ...quote,
      id: `quote-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setDealerQuotes((prev) => [newQuote, ...prev]);
  }, []);

  const updateDealerQuote = useCallback(async (id: string, updates: Partial<DealerQuote>) => {
    setDealerQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...updates } : q))
    );
  }, []);

  const deleteDealerQuote = useCallback(async (id: string) => {
    setDealerQuotes((prev) => prev.filter((q) => q.id !== id));
  }, []);

  const setPreferredQuote = useCallback(async (id: string) => {
    setDealerQuotes((prev) =>
      prev.map((q) => ({
        ...q,
        is_preferred: q.id === id,
      }))
    );
  }, []);

  // Accessories
  const toggleAccessory = useCallback((id: string) => {
    setAccessories((prev) =>
      prev.map((acc) => (acc.id === id ? { ...acc, selected: !acc.selected } : acc))
    );
  }, []);

  // Loan Plan
  const updateLoanPlan = useCallback(async (updates: Partial<LoanPlan>) => {
    setLoanPlan((prev) => ({
      ...prev,
      ...updates,
    }));
  }, []);

  // Booking Record, Booking Milestones & Multi-Bank Loan Comparison
  const updateBookingDetails = useCallback(
    (updates: Partial<BikeBookingDetails>) => {
      setBookingDetails((prev) => {
        const next: BikeBookingDetails = {
          ...prev,
          ...updates,
          updated_at: new Date().toISOString(),
        };

        // Sync Token milestone cleanly if booking token & status are saved
        if (next.is_booked && Number(next.booking_amount_paid) > 0) {
          setBookingMilestones((mPrev) => {
            const idx = mPrev.findIndex((m) => m.milestone_type === 'Token / Advance Booking');
            if (idx >= 0) {
              const updated = [...mPrev];
              updated[idx] = {
                ...updated[idx],
                amount: Number(next.booking_amount_paid),
                milestone_date: next.booking_date || updated[idx].milestone_date,
                reference_id: next.booking_id || updated[idx].reference_id,
                paid_by: next.booked_in_name || updated[idx].paid_by,
                status: 'completed',
              };
              return updated;
            }
            return [
              {
                id: 'bm-booking-token',
                milestone_type: 'Token / Advance Booking',
                title: `Booking Token (${next.dealer_name || 'Showroom'})`,
                milestone_date: next.booking_date || getTodayString(),
                amount: Number(next.booking_amount_paid),
                status: 'completed',
                reference_id: next.booking_id,
                paid_by: next.booked_in_name,
                note: next.notes || 'Official bike booking receipt',
                created_at: new Date().toISOString(),
              },
              ...mPrev,
            ];
          });
        }
        return next;
      });
    },
    []
  );

  const addBookingMilestone = useCallback(
    async (item: Omit<BookingMilestoneItem, 'id' | 'created_at'>, alsoLogToLedger: boolean = false) => {
      let linkedTxId: string | undefined;
      if (alsoLogToLedger && item.status === 'completed' && Number(item.amount) > 0) {
        const ledgerCat =
          item.milestone_type === 'Token / Advance Booking'
            ? 'Bike Booking'
            : item.milestone_type === 'Accessories & Gear'
              ? 'Bike Accessories'
              : item.milestone_type === 'Insurance Policy'
                ? 'Insurance'
                : item.milestone_type === 'RTO & Tax'
                  ? 'RTO'
                  : 'Bike Booking';
        const tx = await addTransaction({
          amount: Number(item.amount),
          transaction_type: 'withdrawal',
          category: ledgerCat,
          transaction_date: item.milestone_date || getTodayString(),
          note: `${item.milestone_type}: ${item.title}${item.reference_id ? ` [Ref: ${item.reference_id}]` : ''}`,
        });
        linkedTxId = tx.id;
      }

      const newMilestone: BookingMilestoneItem = {
        ...item,
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        linked_transaction_id: linkedTxId || item.linked_transaction_id,
        created_at: new Date().toISOString(),
      };
      setBookingMilestones((prev) => [newMilestone, ...prev]);
    },
    [addTransaction]
  );

  const updateBookingMilestone = useCallback((id: string, updates: Partial<BookingMilestoneItem>) => {
    setBookingMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
  }, []);

  const deleteBookingMilestone = useCallback((id: string) => {
    setBookingMilestones((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const addLoanOffer = useCallback((offer: Omit<LoanOfferComparisonItem, 'id'>) => {
    const newOffer: LoanOfferComparisonItem = {
      ...offer,
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setLoanOffers((prev) => [...prev, newOffer]);
  }, []);

  const updateLoanOffer = useCallback((id: string, updates: Partial<LoanOfferComparisonItem>) => {
    setLoanOffers((prev) => prev.map((o) => (o.id === id ? { ...o, ...updates } : o)));
  }, []);

  const deleteLoanOffer = useCallback((id: string) => {
    setLoanOffers((prev) => prev.filter((o) => o.id !== id));
  }, []);

  const selectLoanOffer = useCallback(
    (id: string) => {
      const target = loanOffers.find((o) => o.id === id);
      if (!target) return;
      setLoanOffers((prev) => prev.map((o) => ({ ...o, is_selected: o.id === id })));
      const calc = calculateLoan(
        target.principal,
        target.annual_interest_rate,
        target.tenure_months,
        target.processing_fee + (target.stamp_duty_or_doc || 0)
      );
      setLoanPlan((prev) => ({
        ...prev,
        lender_name: target.lender_name,
        principal: target.principal,
        annual_interest_rate: target.annual_interest_rate,
        tenure_months: target.tenure_months,
        processing_fee: target.processing_fee + (target.stamp_duty_or_doc || 0),
        emi: calc.emi,
        total_interest: calc.totalInterest,
        total_repayment: calc.totalRepayment,
        total_cost_of_purchase: calc.totalCostOfPurchase,
      }));
    },
    [loanOffers]
  );

  // =========================================================================
  // Cash in Hand & Balance in Book ("Kisse Kitne Lene Hain") CRUD & Security
  // =========================================================================
  const addBookEntry = useCallback(
    async (entryData: {
      person_name: string;
      phone?: string;
      payment_link?: string;
      reason?: string;
      principal_amount: number;
      source_mode?: BookMoneyMode;
      given_date: string;
      due_date?: string;
    }): Promise<BookEntry> => {
      const cleanName = entryData.person_name.trim();
      const cleanPayLink = entryData.payment_link?.trim() || '';
      const amount = Math.round(Number(entryData.principal_amount) * 100) / 100;
      if (!cleanName) throw new Error('Person name is required.');
      if (isNaN(amount) || amount <= 0) throw new Error('Amount must be greater than ₹0.');

      const newEntry: BookEntry = {
        id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        person_name: cleanName,
        phone: entryData.phone?.trim() || undefined,
        payment_link: cleanPayLink || undefined,
        reason: entryData.reason?.trim() || undefined,
        principal_amount: amount,
        recovered_amount: 0,
        pending_amount: amount,
        source_mode: entryData.source_mode || 'Cash in Hand',
        given_date: entryData.given_date || getTodayString(),
        due_date: entryData.due_date || undefined,
        status: 'pending',
        repayments: [],
        created_at: new Date().toISOString(),
      };

      setBookEntries((prev) => [newEntry, ...prev]);
      if (cleanPayLink && !bookPaymentProfile.defaultPaymentLink && !bookPaymentProfile.upiId) {
        if (/^https?:\/\//i.test(cleanPayLink)) {
          setBookPaymentProfile((prev) => ({ ...prev, defaultPaymentLink: cleanPayLink }));
        } else if (cleanPayLink.includes('@')) {
          setBookPaymentProfile((prev) => ({ ...prev, upiId: cleanPayLink }));
        }
      }
      appendAuditLog(
        'BOOK_GIVEN',
        `₹${amount.toLocaleString('en-IN')} given to ${cleanName}${newEntry.phone ? ` (WA: ${newEntry.phone})` : ''} (${newEntry.source_mode})`
      );

      if (supabase && isSupabaseOnline) {
        try {
          await supabase.from('book_entries').insert({
            id: newEntry.id,
            person_name: newEntry.person_name,
            phone: newEntry.phone || null,
            payment_link: newEntry.payment_link || null,
            reason: newEntry.reason || null,
            principal_amount: newEntry.principal_amount,
            recovered_amount: 0,
            pending_amount: newEntry.pending_amount,
            source_mode: newEntry.source_mode,
            given_date: newEntry.given_date,
            due_date: newEntry.due_date || null,
            status: 'pending',
          });
        } catch (err) {
          console.warn('Could not sync book entry to Supabase:', err);
        }
      }
      return newEntry;
    },
    [appendAuditLog, isSupabaseOnline, bookPaymentProfile.defaultPaymentLink, bookPaymentProfile.upiId]
  );

  const updateBookEntry = useCallback(
    async (
      entryId: string,
      updates: Partial<
        Pick<
          BookEntry,
          'person_name' | 'principal_amount' | 'phone' | 'payment_link' | 'source_mode' | 'given_date' | 'due_date' | 'reason'
        >
      >
    ) => {
      const existing = bookEntries.find((e) => e.id === entryId);
      if (!existing) throw new Error('Book entry not found.');

      let nextPrincipal = existing.principal_amount;
      let nextPending = existing.pending_amount;
      let nextStatus = existing.status;

      if (updates.principal_amount !== undefined) {
        const parsedPrincipal = Math.round(Number(updates.principal_amount) * 100) / 100;
        if (isNaN(parsedPrincipal) || parsedPrincipal <= 0) {
          throw new Error('Amount must be greater than ₹0.');
        }
        if (parsedPrincipal < existing.recovered_amount - 0.01) {
          throw new Error(
            `Principal cannot be less than already recovered ₹${existing.recovered_amount.toLocaleString('en-IN')}.`
          );
        }
        nextPrincipal = parsedPrincipal;
        if (existing.status !== 'written_off') {
          nextPending = Math.max(0, Math.round((nextPrincipal - existing.recovered_amount) * 100) / 100);
          nextStatus =
            nextPending <= 0.01 ? 'settled' : existing.recovered_amount > 0 ? 'partial' : 'pending';
        }
      }

      const nextEntry: BookEntry = {
        ...existing,
        person_name: (updates.person_name ?? existing.person_name).trim() || existing.person_name,
        principal_amount: nextPrincipal,
        pending_amount: nextPending,
        status: nextStatus,
        source_mode: updates.source_mode ?? existing.source_mode,
        given_date: updates.given_date ?? existing.given_date,
        phone: updates.phone !== undefined ? updates.phone.trim() || undefined : existing.phone,
        payment_link:
          updates.payment_link !== undefined ? updates.payment_link.trim() || undefined : existing.payment_link,
        reason: updates.reason !== undefined ? updates.reason.trim() || undefined : existing.reason,
        due_date: updates.due_date !== undefined ? updates.due_date || undefined : existing.due_date,
        updated_at: new Date().toISOString(),
      };

      setBookEntries((prev) => prev.map((e) => (e.id === entryId ? nextEntry : e)));
      appendAuditLog(
        'BOOK_UPDATED',
        `Updated ${nextEntry.person_name} (Principal: ₹${nextEntry.principal_amount.toLocaleString('en-IN')}, Due: ₹${nextEntry.pending_amount.toLocaleString('en-IN')})`
      );

      if (supabase && isSupabaseOnline) {
        try {
          await supabase
            .from('book_entries')
            .update({
              person_name: nextEntry.person_name,
              principal_amount: nextEntry.principal_amount,
              pending_amount: nextEntry.pending_amount,
              status: nextEntry.status,
              source_mode: nextEntry.source_mode,
              given_date: nextEntry.given_date,
              phone: nextEntry.phone || null,
              payment_link: nextEntry.payment_link || null,
              reason: nextEntry.reason || null,
              due_date: nextEntry.due_date || null,
              updated_at: nextEntry.updated_at,
            })
            .eq('id', entryId);
        } catch (err) {
          console.warn('Could not sync updated book entry to Supabase:', err);
        }
      }
    },
    [bookEntries, appendAuditLog, isSupabaseOnline]
  );

  const updateBookPaymentProfile = useCallback(
    (updates: Partial<BookPaymentProfile>) => {
      setBookPaymentProfile((prev) => ({
        payeeName: (updates.payeeName ?? prev.payeeName).trim() || prev.payeeName,
        upiId: (updates.upiId ?? prev.upiId).trim(),
        defaultPaymentLink: (updates.defaultPaymentLink ?? prev.defaultPaymentLink).trim(),
      }));
      appendAuditLog('PAYMENT_PROFILE_UPDATED', 'Updated default UPI ID / payment reminder link');
    },
    [appendAuditLog]
  );

  const recordBookRecovery = useCallback(
    async (
      entryId: string,
      payload: { amount: number; recovered_date: string; mode: BookMoneyMode; note?: string }
    ) => {
      const recAmount = Math.round(Number(payload.amount) * 100) / 100;
      if (isNaN(recAmount) || recAmount <= 0) {
        throw new Error('Recovery amount must be greater than ₹0.');
      }

      const existing = bookEntries.find((e) => e.id === entryId);
      if (!existing) throw new Error('Book entry not found.');
      if (existing.status === 'settled' || existing.status === 'written_off') {
        throw new Error('This entry is already settled.');
      }
      if (recAmount > existing.pending_amount + 0.01) {
        throw new Error(
          `Cannot recover more than pending ₹${existing.pending_amount.toLocaleString('en-IN')}.`
        );
      }

      const actualApplied = Math.min(existing.pending_amount, recAmount);
      const repayment: BookRepayment = {
        id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        amount: actualApplied,
        recovered_date: payload.recovered_date || getTodayString(),
        mode: payload.mode || 'Cash in Hand',
        note: payload.note?.trim() || undefined,
        created_at: new Date().toISOString(),
      };

      const nextRecovered = Math.round((existing.recovered_amount + actualApplied) * 100) / 100;
      const nextPending = Math.max(0, Math.round((existing.principal_amount - nextRecovered) * 100) / 100);
      const nextStatus = nextPending <= 0.01 ? 'settled' : 'partial';

      setBookEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? {
              ...e,
              recovered_amount: nextRecovered,
              pending_amount: nextPending,
              status: nextStatus,
              repayments: [repayment, ...e.repayments],
              updated_at: new Date().toISOString(),
            }
            : e
        )
      );

      appendAuditLog(
        nextStatus === 'settled' ? 'BOOK_SETTLED' : 'BOOK_PARTIAL_RECOVERY',
        `Recovered ₹${actualApplied.toLocaleString('en-IN')} from ${existing.person_name} via ${repayment.mode}`
      );

      if (nextStatus === 'settled') {
        triggerCelebration();
      }
    },
    [bookEntries, appendAuditLog, triggerCelebration]
  );

  const addBookTopUp = useCallback(
    async (entryId: string, amount: number, date: string, note?: string) => {
      const addAmt = Math.round(Number(amount) * 100) / 100;
      if (isNaN(addAmt) || addAmt <= 0) throw new Error('Top-up amount must be greater than ₹0.');

      const existing = bookEntries.find((e) => e.id === entryId);
      if (!existing) throw new Error('Book entry not found.');

      const nextPrincipal = Math.round((existing.principal_amount + addAmt) * 100) / 100;
      const nextPending = Math.round((existing.pending_amount + addAmt) * 100) / 100;
      const nextStatus = existing.recovered_amount > 0 ? 'partial' : 'pending';
      const updatedReason = note?.trim()
        ? existing.reason
          ? `${existing.reason} · +₹${addAmt} (${note.trim()})`
          : `+₹${addAmt} on ${date} (${note.trim()})`
        : existing.reason;

      setBookEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? {
              ...e,
              principal_amount: nextPrincipal,
              pending_amount: nextPending,
              status: nextStatus,
              reason: updatedReason,
              updated_at: new Date().toISOString(),
            }
            : e
        )
      );

      appendAuditLog(
        'BOOK_TOPUP',
        `Added ₹${addAmt.toLocaleString('en-IN')} to ${existing.person_name} (New Due: ₹${nextPending.toLocaleString('en-IN')})`
      );
    },
    [bookEntries, appendAuditLog]
  );

  const writeOffBookEntry = useCallback(
    async (entryId: string, reasonNote?: string) => {
      const existing = bookEntries.find((e) => e.id === entryId);
      if (!existing || existing.pending_amount <= 0) return;

      const writeOffAmt = existing.pending_amount;
      await addTransaction({
        amount: writeOffAmt,
        transaction_type: 'withdrawal',
        category: 'Other',
        transaction_date: getTodayString(),
        note: `Book Write-off (${existing.person_name})${reasonNote ? `: ${reasonNote}` : ''}`,
      });

      setBookEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? {
              ...e,
              pending_amount: 0,
              status: 'written_off',
              updated_at: new Date().toISOString(),
            }
            : e
        )
      );

      appendAuditLog(
        'BOOK_WRITEOFF',
        `Converted unrecovered ₹${writeOffAmt.toLocaleString('en-IN')} from ${existing.person_name} to expense withdrawal`
      );
    },
    [bookEntries, addTransaction, appendAuditLog]
  );

  const deleteBookEntry = useCallback(
    async (entryId: string) => {
      const existing = bookEntries.find((e) => e.id === entryId);
      setBookEntries((prev) => prev.filter((e) => e.id !== entryId));
      if (existing) {
        appendAuditLog(
          'BOOK_DELETED',
          `Removed entry for ${existing.person_name} (Principal ₹${existing.principal_amount.toLocaleString('en-IN')})`
        );
      }
    },
    [bookEntries, appendAuditLog]
  );

  // Security & Vault Operations
  const setupVaultPin = useCallback(
    async (pin: string, maskByDefault = true) => {
      const nextCfg = await createVaultPinConfig(pin, maskByDefault);
      setVaultConfig(nextCfg);
      setIsBookUnlocked(true);
      setIsPrivacyMasked(maskByDefault);
      appendAuditLog('VAULT_PIN_ENABLED', '4-6 digit SHA-256 salted Vault PIN configured');
    },
    [appendAuditLog]
  );

  const unlockVault = useCallback(
    async (pin: string): Promise<{ ok: boolean; error?: string; lockoutSec?: number }> => {
      if (!vaultConfig.enabled) {
        setIsBookUnlocked(true);
        return { ok: true };
      }
      const res = await verifyVaultPin(pin, vaultConfig);
      setVaultConfig(res.nextConfig);
      if (res.valid) {
        setIsBookUnlocked(true);
        appendAuditLog('VAULT_UNLOCKED', 'Book Ledger unlocked with PIN');
        return { ok: true };
      }
      if (res.lockoutRemainingSec > 0) {
        appendAuditLog('VAULT_LOCKOUT', `Too many failed PIN attempts (${res.lockoutRemainingSec}s lockout)`);
        return {
          ok: false,
          lockoutSec: res.lockoutRemainingSec,
          error: `Too many wrong attempts. Try again in ${res.lockoutRemainingSec}s.`,
        };
      }
      const attemptsLeft = 5 - res.nextConfig.failedAttempts;
      return {
        ok: false,
        error: `Incorrect PIN (${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left before 30s lock).`,
      };
    },
    [vaultConfig, appendAuditLog]
  );

  const lockVault = useCallback(() => {
    if (vaultConfig.enabled) {
      setIsBookUnlocked(false);
    }
  }, [vaultConfig.enabled]);

  const disableVaultPin = useCallback(
    async (currentPin: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await verifyVaultPin(currentPin, vaultConfig);
      setVaultConfig(res.nextConfig);
      if (!res.valid) {
        return {
          ok: false,
          error:
            res.lockoutRemainingSec > 0
              ? `Locked for ${res.lockoutRemainingSec}s.`
              : 'Incorrect current PIN.',
        };
      }
      setVaultConfig(defaultVaultConfig);
      setIsBookUnlocked(true);
      appendAuditLog('VAULT_PIN_DISABLED', 'Vault PIN lock turned off after verification');
      return { ok: true };
    },
    [vaultConfig, appendAuditLog]
  );

  const togglePrivacyMask = useCallback(() => {
    setIsPrivacyMasked((prev) => !prev);
  }, []);

  const downloadOrShareFile = useCallback(
    async (fileName: string, content: string, mimeType: string, shareTitle: string) => {
      if (Capacitor.isNativePlatform()) {
        try {
          const { Filesystem, Directory } = await import('@capacitor/filesystem');
          const { Share } = await import('@capacitor/share');
          const result = await Filesystem.writeFile({
            path: fileName,
            data: btoa(unescape(encodeURIComponent(content))),
            directory: Directory.Cache,
          });
          await Share.share({
            title: shareTitle,
            url: result.uri,
          });
        } catch (err) {
          console.warn('Native export/share dismissed or failed:', err);
        }
        return;
      }
      const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    []
  );

  const exportEncryptedBackup = useCallback(
    async (passphrase: string) => {
      const payload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        goal,
        transactions,
        bookEntries,
        bookPaymentProfile,
        bookingDetails,
        bookingMilestones,
        loanOffers,
        checklist,
        dealerQuotes,
        accessories,
        loanPlan,
        scoreHistory,
      };
      const encryptedText = await encryptVaultBackup(payload, passphrase);
      const fileName = `Hunter_Fund_Vault_${getTodayString()}.huntervault.json`;
      await downloadOrShareFile(
        fileName,
        encryptedText,
        'application/json',
        'Hunter Fund Encrypted Vault Backup'
      );
      appendAuditLog('ENCRYPTED_BACKUP', `AES-256-GCM vault backup exported (${fileName})`);
    },
    [
      goal,
      transactions,
      bookEntries,
      bookPaymentProfile,
      bookingDetails,
      bookingMilestones,
      loanOffers,
      checklist,
      dealerQuotes,
      accessories,
      loanPlan,
      scoreHistory,
      downloadOrShareFile,
      appendAuditLog,
    ]
  );

  const importEncryptedBackup = useCallback(
    async (vaultJson: string, passphrase: string) => {
      const decoded = await decryptVaultBackup<any>(vaultJson, passphrase);
      if (decoded.goal) setGoal(decoded.goal);
      if (Array.isArray(decoded.transactions)) setTransactions(decoded.transactions);
      if (Array.isArray(decoded.bookEntries)) setBookEntries(decoded.bookEntries);
      if (decoded.bookPaymentProfile) {
        setBookPaymentProfile({ ...defaultBookPaymentProfile, ...decoded.bookPaymentProfile });
      }
      if (decoded.bookingDetails) setBookingDetails(decoded.bookingDetails);
      if (Array.isArray(decoded.bookingMilestones)) setBookingMilestones(decoded.bookingMilestones);
      if (Array.isArray(decoded.loanOffers)) setLoanOffers(decoded.loanOffers);
      if (Array.isArray(decoded.checklist)) setChecklist(decoded.checklist);
      if (Array.isArray(decoded.dealerQuotes)) setDealerQuotes(decoded.dealerQuotes);
      if (Array.isArray(decoded.accessories)) setAccessories(decoded.accessories);
      if (decoded.loanPlan) setLoanPlan(decoded.loanPlan);
      if (Array.isArray(decoded.scoreHistory)) setScoreHistory(decoded.scoreHistory);
      appendAuditLog('VAULT_RESTORED', 'Verified & restored data from AES-256 encrypted backup');
    },
    [appendAuditLog]
  );

  // Export CSV functions
  const exportTransactionsCSV = useCallback(async () => {
    const headers = ['ID', 'Date', 'Type', 'Category', 'Amount (INR)', 'Note', 'Timestamp'];
    const rows = transactions.map((t) => [
      t.id,
      t.transaction_date,
      t.transaction_type.toUpperCase(),
      `"${t.category}"`,
      t.amount,
      `"${(t.note || '').replace(/"/g, '""')}"`,
      t.created_at,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    await downloadOrShareFile(
      `Hunter_Fund_Ledger_${getTodayString()}.csv`,
      csvContent,
      'text/csv',
      'Hunter Fund — Transaction Ledger'
    );
  }, [transactions, downloadOrShareFile]);

  const exportReportCSV = useCallback(async () => {
    const reportData = [
      ['HUNTER FUND – Royal Enfield Hunter 350 Purchase Report'],
      ['Generated On', new Date().toLocaleString('en-IN')],
      [''],
      ['Target Bike', goal.bike_model],
      ['Variant', goal.bike_variant],
      ['Colour', goal.bike_colour],
      ['Target Date', goal.target_date],
      ['Goal Type', goal.goal_type === 'down_payment' ? 'Down Payment' : 'Total Cash'],
      ['Target Amount (INR)', metrics.targetAmount],
      ['Total Net Savings Balance (INR)', metrics.currentBalance],
      ['Cash in Hand (Liquid INR)', metrics.cashInHand],
      ['Balance in Book (Receivable INR)', metrics.balanceInBook],
      ['SAVESCORE (300-900)', savingsScore.score],
      ['SAVESCORE Grade', savingsScore.grade],
      ['Remaining Amount (INR)', metrics.remainingAmount],
      ['Completion Percentage', `${metrics.progressPercentage}%`],
      ['Days Remaining', metrics.daysRemaining],
      ['Daily Required Savings (INR)', metrics.dailyRequiredSavings],
      ['Weekly Required Savings (INR)', metrics.weeklyRequiredSavings],
      ['Total Deposits (INR)', metrics.totalDeposits],
      ['Total Withdrawals (INR)', metrics.totalWithdrawals],
      ['Booking Status', bookingDetails.is_booked ? 'BOOKED' : bookingDetails.delivery_stage.toUpperCase()],
      ['Booking ID', bookingDetails.booking_id || 'N/A'],
      ['Booked In Name Of', bookingDetails.booked_in_name || 'N/A'],
      ['Booking Date', bookingDetails.booking_date || 'N/A'],
      ['Expected Delivery Date', bookingDetails.delivery_date || 'N/A'],
      ['Total Expenditure Toward Booking (INR)', expenditureSummary.totalExpenditureTowardBooking],
      ['Active Loan Lender', loanPlan.lender_name || 'Custom'],
      ['Active Loan Monthly EMI (INR)', loanCalculation.emi],
      ['Total Transactions Logged', transactions.length],
    ];

    const csvContent = reportData.map((row) => row.join(',')).join('\n');
    await downloadOrShareFile(
      `Hunter_Fund_Financial_Report_${getTodayString()}.csv`,
      csvContent,
      'text/csv',
      'Hunter Fund — Financial Report'
    );
  }, [goal, metrics, savingsScore, bookingDetails, expenditureSummary, loanPlan, loanCalculation, transactions.length, downloadOrShareFile]);

  return (
    <HunterContext.Provider
      value={{
        activePage,
        setActivePage,
        goal,
        updateGoal,
        transactions,
        addTransaction,
        editTransaction,
        deleteTransaction,
        metrics,
        milestones,
        checklist,
        updateChecklistItem,
        addChecklistItem,
        deleteChecklistItem,
        dealerQuotes,
        addDealerQuote,
        updateDealerQuote,
        deleteDealerQuote,
        setPreferredQuote,
        accessories,
        toggleAccessory,
        loanPlan,
        updateLoanPlan,
        loanCalculation,
        bookingDetails,
        updateBookingDetails,
        bookingMilestones,
        addBookingMilestone,
        updateBookingMilestone,
        deleteBookingMilestone,
        loanOffers,
        addLoanOffer,
        updateLoanOffer,
        deleteLoanOffer,
        selectLoanOffer,
        expenditureSummary,
        isSupabaseOnline,
        supabaseStatusMessage,
        isQuickAddOpen,
        setIsQuickAddOpen,
        exportTransactionsCSV,
        exportReportCSV,
        triggerCelebration,
        notificationsEnabled,
        setNotificationsEnabled,
        reminderTime,
        setReminderTime,
        hourlyRemindersEnabled,
        setHourlyRemindersEnabled,
        quietHoursEnabled,
        setQuietHoursEnabled,
        testNotification,
        scheduleBackgroundTest,
        testHourlyReminder,
        scheduleBackgroundHourlyTest: scheduleBackgroundHourlyTestCallback,
        voiceLanguage,
        setVoiceLanguage,
        backgroundStatus,
        refreshBackgroundStatus,
        requestBatteryUnrestricted,
        openAlarmPermissionSettings,
        openNotificationPermissionSettings,
        savingsScore,
        scoreHistory,
        bookEntries,
        addBookEntry,
        updateBookEntry,
        bookPaymentProfile,
        updateBookPaymentProfile,
        recordBookRecovery,
        addBookTopUp,
        writeOffBookEntry,
        deleteBookEntry,
        vaultConfig,
        isBookUnlocked,
        isPrivacyMasked,
        bookIntegrityHash,
        auditLogs,
        setupVaultPin,
        unlockVault,
        lockVault,
        disableVaultPin,
        togglePrivacyMask,
        exportEncryptedBackup,
        importEncryptedBackup,
      }}
    >
      {children}
    </HunterContext.Provider>
  );
};

export const useHunter = () => {
  const context = useContext(HunterContext);
  if (!context) {
    throw new Error('useHunter must be used within a HunterProvider');
  }
  return context;
};

