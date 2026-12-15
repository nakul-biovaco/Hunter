import {
  Milestone,
  ChecklistItem,
  DealerQuote,
  AccessoryItem,
  BookingMilestoneType,
  BookingMilestoneItem,
  BikeBookingDetails,
  LoanOfferComparisonItem,
  DeliveryStage,
} from '../types';
import { addDaysToDateString, formatINR, getTodayString } from './formatters';

export function getInitialDefaultTargetDate(): string {
  const today = getTodayString();
  const candidate = '2027-01-10';
  return candidate > today ? candidate : addDaysToDateString(today, 30);
}

export const APP_CONFIG = {
  name: 'HUNTER FUND',
  subtitle: 'Hunter 350 Purchase Planner',
  bikeModel: 'Royal Enfield Hunter 350',
  defaultVariant: 'Dapper / Rio Edition',
  defaultColour: 'Mumbai Yellow',
  defaultTargetDate: getInitialDefaultTargetDate(),
  defaultTargetAmount: 130000,
  defaultOpeningBalance: 0,
  initialRecordedDeposit: 52000,
  initialTransactionNote: 'Previous savings balance',
  initialTransactionDate: '2026-10-30',
  currency: 'INR',
  currencySymbol: '₹',
  timezone: 'Asia/Kolkata',
};

export const DEPOSIT_CATEGORIES = [
  'Daily Savings',
  'Salary',
  'Business Income',
  'Scholarship',
  'Personal Contribution',
  'Other Income',
] as const;

export const WITHDRAWAL_CATEGORIES = [
  'Personal Expense',
  'Bike Booking',
  'Bike Accessories',
  'Insurance',
  'RTO',
  'Emergency',
  'Other',
] as const;

export function buildDynamicMilestones(targetAmount: number, bikeColour?: string): Milestone[] {
  const safeTarget = Math.max(1000, Math.round(Number(targetAmount) || APP_CONFIG.defaultTargetAmount));
  const colour = (bikeColour || APP_CONFIG.defaultColour).trim();

  if (safeTarget === 130000) {
    return [
      { amount: 10000, label: '₹10,000 Milestone', description: 'First gear engaged. Ignition spark initiated.', iconName: 'Sparkles' },
      { amount: 25000, label: '₹25,000 Milestone', description: 'Booking amount & initial gear secured.', iconName: 'Key' },
      { amount: 50000, label: '₹50,000 Milestone', description: 'Substantial down payment base reached.', iconName: 'ShieldCheck' },
      { amount: 75000, label: '₹75,000 Milestone', description: 'Halfway cruising through the target corridor.', iconName: 'Gauge' },
      { amount: 100000, label: '₹1,00,000 Milestone', description: 'Six figures unlocked! The Hunter 350 is within reach.', iconName: 'Award' },
      { amount: 115000, label: '₹1,15,000 Milestone', description: 'Final stretch. Pre-delivery inspection readiness.', iconName: 'Flame' },
      { amount: 130000, label: `${formatINR(130000)} Target Conquered`, description: `Mission accomplished! Ready to roll out the ${colour}.`, iconName: 'Trophy' },
    ];
  }

  const ratios = [0.08, 0.2, 0.38, 0.58, 0.77, 0.89, 1.0];
  const step = safeTarget >= 50000 ? 1000 : safeTarget >= 15000 ? 500 : 100;
  const descriptors = [
    'First gear engaged. Ignition spark initiated.',
    'Booking reserve & safety gear secured.',
    'Solid momentum built towards your fund.',
    'Over halfway cruising through target corridor.',
    'Strong capital cushion locked in.',
    'Final stretch. Pre-delivery readiness.',
    `Mission accomplished! Ready to roll out the ${colour}.`,
  ];
  const icons = ['Sparkles', 'Key', 'ShieldCheck', 'Gauge', 'Award', 'Flame', 'Trophy'];

  const rawAmounts = ratios.map((r, idx) =>
    idx === ratios.length - 1 ? safeTarget : Math.max(step, Math.round((safeTarget * r) / step) * step)
  );
  // Guarantee strictly increasing amounts below target
  const unique: number[] = [];
  rawAmounts.forEach((amt, idx) => {
    if (idx === rawAmounts.length - 1) {
      unique.push(safeTarget);
    } else if (amt < safeTarget && (unique.length === 0 || amt > unique[unique.length - 1])) {
      unique.push(amt);
    }
  });
  if (unique[unique.length - 1] !== safeTarget) unique.push(safeTarget);

  return unique.map((amount, idx) => {
    const isFinal = idx === unique.length - 1;
    const labelPrefix = formatINR(amount);
    return {
      amount,
      label: isFinal ? `${labelPrefix} Target Conquered` : `${labelPrefix} Milestone`,
      description: isFinal ? descriptors[6] : descriptors[Math.min(idx, 5)],
      iconName: isFinal ? 'Trophy' : icons[Math.min(idx, 5)],
    };
  });
}

export const DEFAULT_MILESTONES: Milestone[] = buildDynamicMilestones(APP_CONFIG.defaultTargetAmount, APP_CONFIG.defaultColour);

export const DEFAULT_CHECKLIST: Omit<ChecklistItem, 'id' | 'created_at'>[] = [
  {
    task_name: 'Finalise dealership',
    category: 'Dealership & Finance',
    status: 'completed',
    due_date: '2026-11-15',
    notes: 'Shortlist top Royal Enfield authorized dealers with best stock of Mumbai Yellow.',
    order_index: 1,
  },
  {
    task_name: 'Compare quotations',
    category: 'Dealership & Finance',
    status: 'in_progress',
    due_date: '2026-11-20',
    notes: 'Compare ex-showroom, insurance quotes, and accessory bundle discounts.',
    order_index: 2,
  },
  {
    task_name: 'Confirm finance eligibility',
    category: 'Dealership & Finance',
    status: 'pending',
    due_date: '2026-12-01',
    notes: 'Verify credit profile and check pre-approved 2-wheeler loans.',
    order_index: 3,
  },
  {
    task_name: 'Confirm interest rate and APR',
    category: 'Dealership & Finance',
    status: 'pending',
    due_date: '2026-12-05',
    notes: 'Negotiate for ~7.7% reducing interest rate.',
    order_index: 4,
  },
  {
    task_name: 'Understand processing fees & foreclosures',
    category: 'Dealership & Finance',
    status: 'pending',
    due_date: '2026-12-10',
    notes: 'Ensure zero foreclosure penalty after 6-12 months if possible.',
    order_index: 5,
  },
  {
    task_name: 'Booking of Hunter 350 Mumbai Yellow',
    category: 'Booking & Documentation',
    status: 'pending',
    due_date: '2026-12-15',
    notes: 'Pay official booking amount (₹5,000) and get booking ID.',
    order_index: 6,
  },
  {
    task_name: 'Verify booking receipt & variant details',
    category: 'Booking & Documentation',
    status: 'pending',
    due_date: '2026-12-16',
    notes: 'Confirm Mid variant with Tripper navigation / alloy wheels specification.',
    order_index: 7,
  },
  {
    task_name: 'Schedule PDI (Pre-Delivery Inspection)',
    category: 'PDI & Inspection',
    status: 'pending',
    due_date: '2027-01-05',
    notes: 'Book daylight time slot at dealership stockyard before registration.',
    order_index: 8,
  },
  {
    task_name: 'Inspect VIN and manufacturing month',
    category: 'PDI & Inspection',
    status: 'pending',
    due_date: '2027-01-06',
    notes: 'Check 10th & 17th characters of chassis number for fresh 2026/2027 build.',
    order_index: 9,
  },
  {
    task_name: 'Check vehicle condition, odometer, tyres & paint',
    category: 'PDI & Inspection',
    status: 'pending',
    due_date: '2027-01-06',
    notes: 'Verify odometer reads < 10 km, no scratches on Mumbai Yellow tank, check fluid levels.',
    order_index: 10,
  },
  {
    task_name: 'Verify insurance policy details',
    category: 'Booking & Documentation',
    status: 'pending',
    due_date: '2027-01-08',
    notes: '1 year Own Damage + 5 years Third Party cover with Zero Depreciation add-on.',
    order_index: 11,
  },
  {
    task_name: 'Verify RTO registration & temporary permit',
    category: 'Booking & Documentation',
    status: 'pending',
    due_date: '2027-01-09',
    notes: 'Verify road tax receipt, engine number, and chassis number on Vahan portal.',
    order_index: 12,
  },
  {
    task_name: 'Final payment & down payment transfer',
    category: 'Delivery & Handover',
    status: 'pending',
    due_date: '2027-01-09',
    notes: 'Transfer remaining target balance from Hunter Fund to dealership.',
    order_index: 13,
  },
  {
    task_name: 'Invoice collection, tool kit & second key',
    category: 'Delivery & Handover',
    status: 'pending',
    due_date: '2027-01-10',
    notes: 'Collect original tax invoice, 2 keys, first-aid kit, tool kit, and warranty booklet.',
    order_index: 14,
  },
  {
    task_name: 'Delivery ceremony & initial fuel fill',
    category: 'Delivery & Handover',
    status: 'pending',
    due_date: '2027-01-10',
    notes: 'First ride on the Royal Enfield Hunter 350 Mumbai Yellow! Target completed.',
    order_index: 15,
  },
];

export const DEFAULT_ACCESSORIES: AccessoryItem[] = [
  {
    id: 'acc-1',
    name: 'Engine Guard (Compact Black)',
    price: 3250,
    isMandatory: true,
    selected: true,
    partNumber: 'KXA00004',
  },
  {
    id: 'acc-2',
    name: 'Sump Guard / Skid Plate',
    price: 3100,
    isMandatory: true,
    selected: true,
    partNumber: 'KXA00008',
  },
  {
    id: 'acc-3',
    name: 'Bar End Mirrors (Black)',
    price: 6450,
    isMandatory: false,
    selected: true,
    partNumber: 'KXA00115',
  },
  {
    id: 'acc-4',
    name: 'Pillion Backrest with Mount',
    price: 2650,
    isMandatory: false,
    selected: false,
    partNumber: 'KXA00092',
  },
  {
    id: 'acc-5',
    name: 'Signature Bench Seat (Ribbed)',
    price: 4500,
    isMandatory: false,
    selected: false,
    partNumber: 'KXA00122',
  },
  {
    id: 'acc-6',
    name: 'Tinted Flyscreen',
    price: 2350,
    isMandatory: false,
    selected: true,
    partNumber: 'KXA00053',
  },
  {
    id: 'acc-7',
    name: 'LED Indicator Set (Front & Rear)',
    price: 4750,
    isMandatory: false,
    selected: false,
    partNumber: 'KXA00096',
  },
];

export const DEFAULT_DEALER_QUOTES: DealerQuote[] = [
  {
    id: 'quote-1',
    dealer_name: 'Speed Motors Royal Enfield',
    location: 'Bandra West, Mumbai',
    ex_showroom: 169656,
    rto: 21500,
    insurance: 11450,
    accessories: 6350,
    other_charges: 1800,
    on_road_price: 210756,
    booking_amount: 5000,
    notes: 'Offering free helmet and 1st year teflon coat voucher. Stock available in Mumbai Yellow.',
    is_preferred: true,
    created_at: '2026-10-31T00:00:00Z',
  },
  {
    id: 'quote-2',
    dealer_name: 'Metro Enfield Flagship Store',
    location: 'Andheri East, Mumbai',
    ex_showroom: 169656,
    rto: 21800,
    insurance: 12200,
    accessories: 9500,
    other_charges: 2500,
    on_road_price: 215656,
    booking_amount: 5000,
    notes: 'Quoting bundled accessory kit including RSA and 5-year extended warranty.',
    is_preferred: false,
    created_at: '2026-10-25T00:00:00Z',
  },
  {
    id: 'quote-3',
    dealer_name: 'Apex Autocraft RE Hub',
    location: 'Thane West',
    ex_showroom: 169656,
    rto: 20900,
    insurance: 10900,
    accessories: 5500,
    other_charges: 1200,
    on_road_price: 208156,
    booking_amount: 2500,
    notes: 'Lowest quotes on insurance and RTO handling fee. Delivery waiting period ~12 days.',
    is_preferred: false,
    created_at: '2026-10-20T00:00:00Z',
  },
];

export const BOOKING_MILESTONE_TYPES: BookingMilestoneType[] = [
  'Token / Advance Booking',
  'Down Payment',
  'Loan Sanction & Margin',
  'Insurance Policy',
  'RTO & Tax',
  'PDI Inspection',
  'Accessories & Gear',
  'Final Settlement',
  'Vehicle Delivery',
];

export const DELIVERY_STAGES: { id: DeliveryStage; label: string; short: string }[] = [
  { id: 'planning', label: 'Pre-Booking Planning', short: 'Planning' },
  { id: 'booked', label: 'Booked at Showroom', short: 'Booked' },
  { id: 'allotted', label: 'Unit / VIN Allotted', short: 'Allotted' },
  { id: 'pdi_done', label: 'PDI & Docs Cleared', short: 'PDI Done' },
  { id: 'delivered', label: 'Bike Delivered', short: 'Delivered' },
];

export function getDefaultBookingDetails(targetDate: string = APP_CONFIG.defaultTargetDate): BikeBookingDetails {
  return {
    is_booked: false,
    booking_id: '',
    booking_date: getTodayString(),
    delivery_date: targetDate,
    booked_in_name: 'Leena Mundhada',
    co_owner_or_guardian: '',
    contact_number: '',
    dealer_name: 'Speed Motors Royal Enfield',
    dealer_location: 'Bandra West, Mumbai',
    sales_executive: '',
    variant: APP_CONFIG.defaultVariant,
    colour: APP_CONFIG.defaultColour,
    booking_amount_paid: 0,
    estimated_on_road: 210756,
    chassis_or_vin: '',
    delivery_stage: 'planning',
    notes: '',
    updated_at: new Date().toISOString(),
  };
}

export function getDefaultBookingMilestones(targetDate: string = APP_CONFIG.defaultTargetDate): BookingMilestoneItem[] {
  const today = getTodayString();
  return [
    {
      id: 'bm-default-1',
      milestone_type: 'Token / Advance Booking',
      title: 'Showroom Booking Receipt',
      milestone_date: today,
      amount: 5000,
      status: 'upcoming',
      reference_id: '',
      paid_by: 'Leena Mundhada',
      note: 'Refundable official Royal Enfield booking token',
      created_at: new Date().toISOString(),
    },
    {
      id: 'bm-default-2',
      milestone_type: 'Loan Sanction & Margin',
      title: '2-Wheeler Finance Approval & Margin',
      milestone_date: addDaysToDateString(targetDate, -7),
      amount: 0,
      status: 'upcoming',
      paid_by: 'Leena Mundhada',
      note: 'Confirm lowest ROI sanction letter before down payment',
      created_at: new Date().toISOString(),
    },
    {
      id: 'bm-default-3',
      milestone_type: 'PDI Inspection',
      title: 'Physical Inspection (VIN & Odometer)',
      milestone_date: addDaysToDateString(targetDate, -2),
      amount: 0,
      status: 'upcoming',
      paid_by: 'Leena Mundhada',
      note: 'Verify chassis month, Mumbai Yellow tank paint finish & <10 km odo',
      created_at: new Date().toISOString(),
    },
    {
      id: 'bm-default-4',
      milestone_type: 'Vehicle Delivery',
      title: 'Key Handover & First Ride',
      milestone_date: targetDate,
      amount: 0,
      status: 'upcoming',
      paid_by: 'Leena Mundhada',
      note: 'Collect tax invoice, insurance, RC receipt & 2 keys',
      created_at: new Date().toISOString(),
    },
  ];
}

export const DEFAULT_LOAN_OFFERS: LoanOfferComparisonItem[] = [
  {
    id: 'offer-sbi',
    lender_name: 'SBI Two-Wheeler Loan',
    principal: 84220,
    annual_interest_rate: 8.65,
    tenure_months: 36,
    processing_fee: 1000,
    stamp_duty_or_doc: 500,
    foreclosure_note: 'Zero prepayment fee after 12 EMIs',
    is_selected: false,
  },
  {
    id: 'offer-hdfc',
    lender_name: 'HDFC EasyRide Finance',
    principal: 84220,
    annual_interest_rate: 7.7,
    tenure_months: 36,
    processing_fee: 1500,
    stamp_duty_or_doc: 500,
    foreclosure_note: '2–3% foreclosure after 6 EMIs',
    is_selected: true,
  },
  {
    id: 'offer-icici',
    lender_name: 'ICICI Bike Loan',
    principal: 84220,
    annual_interest_rate: 9.25,
    tenure_months: 36,
    processing_fee: 1800,
    stamp_duty_or_doc: 600,
    foreclosure_note: 'Fast 2-hour dealer counter approval',
    is_selected: false,
  },
  {
    id: 'offer-bajaj',
    lender_name: 'Bajaj Auto Finance',
    principal: 84220,
    annual_interest_rate: 10.5,
    tenure_months: 36,
    processing_fee: 2499,
    stamp_duty_or_doc: 750,
    foreclosure_note: 'Low documentation, higher APR',
    is_selected: false,
  },
];

