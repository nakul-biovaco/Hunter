import React, { useState, useMemo, useEffect } from 'react';
import {
  RotateCcw,
  Calculator,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Award,
  Building2,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useHunter } from '../../context/HunterContext';
import { calculateLoan } from '../../lib/calculations';
import { formatINR } from '../../lib/formatters';
import { LoanOfferComparisonItem } from '../../types';
import { PageHeader } from '../common/PageHeader';
import { HunterHeroCard } from '../common/HunterHeroCard';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

const PRESET_TENURES = [12, 24, 36, 48];

export const LoanCalculatorView: React.FC = () => {
  const {
    loanPlan,
    updateLoanPlan,
    loanCalculation,
    loanOffers,
    addLoanOffer,
    updateLoanOffer,
    deleteLoanOffer,
    selectLoanOffer,
    expenditureSummary,
    metrics,
  } = useHunter();

  const [activeTab, setActiveTab] = useState<'compare' | 'calculator'>('compare');
  const [principal, setPrincipal] = useState(loanPlan.principal);
  const [rate, setRate] = useState(loanPlan.annual_interest_rate);
  const [tenure, setTenure] = useState(loanPlan.tenure_months);
  const [processingFee, setProcessingFee] = useState(loanPlan.processing_fee);

  // Add/Edit Lender Offer Modal
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<LoanOfferComparisonItem | null>(null);
  const [offerLender, setOfferLender] = useState('');
  const [offerPrincipal, setOfferPrincipal] = useState(String(loanPlan.principal));
  const [offerRate, setOfferRate] = useState('8.5');
  const [offerTenure, setOfferTenure] = useState(36);
  const [offerProcFee, setOfferProcFee] = useState('1200');
  const [offerDocFee, setOfferDocFee] = useState('500');
  const [offerNote, setOfferNote] = useState('');

  useEffect(() => {
    setPrincipal(loanPlan.principal);
    setRate(loanPlan.annual_interest_rate);
    setTenure(loanPlan.tenure_months);
    setProcessingFee(loanPlan.processing_fee);
  }, [loanPlan]);

  const handleUpdate = (updates: {
    principal?: number;
    annual_interest_rate?: number;
    tenure_months?: number;
    processing_fee?: number;
  }) => {
    const newPrincipal = updates.principal ?? principal;
    const newRate = updates.annual_interest_rate ?? rate;
    const newTenure = updates.tenure_months ?? tenure;
    const newFee = updates.processing_fee ?? processingFee;

    if (updates.principal !== undefined) setPrincipal(newPrincipal);
    if (updates.annual_interest_rate !== undefined) setRate(newRate);
    if (updates.tenure_months !== undefined) setTenure(newTenure);
    if (updates.processing_fee !== undefined) setProcessingFee(newFee);

    updateLoanPlan(updates);
  };

  const handleResetExample = () => {
    handleUpdate({
      principal: 84220,
      annual_interest_rate: 7.7,
      tenure_months: 36,
      processing_fee: 1500,
    });
  };

  // Suggested loan need: On-Road minus Total Fund (or already paid)
  const suggestedLoanNeed = Math.max(
    0,
    Math.round(expenditureSummary.estimatedOnRoad - Math.max(metrics.currentBalance, expenditureSummary.totalExpenditureTowardBooking))
  );

  // Compute comparison metrics across all lender offers
  const evaluatedOffers = useMemo(() => {
    return loanOffers.map((offer) => {
      const totalFees = (Number(offer.processing_fee) || 0) + (Number(offer.stamp_duty_or_doc) || 0);
      const calc = calculateLoan(offer.principal, offer.annual_interest_rate, offer.tenure_months, totalFees);
      return {
        offer,
        totalFees,
        ...calc,
      };
    });
  }, [loanOffers]);

  const lowestEmiId = useMemo(() => {
    if (evaluatedOffers.length === 0) return '';
    return [...evaluatedOffers].sort((a, b) => a.emi - b.emi)[0].offer.id;
  }, [evaluatedOffers]);

  const cheapestTotal = useMemo(() => {
    if (evaluatedOffers.length === 0) return null;
    return [...evaluatedOffers].sort((a, b) => a.totalCostOfPurchase - b.totalCostOfPurchase)[0];
  }, [evaluatedOffers]);

  const chartData = useMemo(() => {
    return evaluatedOffers.map((item) => ({
      name: item.offer.lender_name.split(' ')[0],
      principal: item.offer.principal,
      interestAndFees: item.totalInterest + item.totalFees,
    }));
  }, [evaluatedOffers]);

  const syncSuggestedPrincipalToAll = () => {
    const p = suggestedLoanNeed > 0 ? suggestedLoanNeed : 80000;
    loanOffers.forEach((o) => updateLoanOffer(o.id, { principal: p }));
    handleUpdate({ principal: p });
  };

  const openAddOfferModal = () => {
    setEditingOffer(null);
    setOfferLender('');
    setOfferPrincipal(String(suggestedLoanNeed > 0 ? suggestedLoanNeed : principal));
    setOfferRate('8.5');
    setOfferTenure(36);
    setOfferProcFee('1200');
    setOfferDocFee('500');
    setOfferNote('');
    setIsOfferModalOpen(true);
  };

  const openEditOfferModal = (offer: LoanOfferComparisonItem) => {
    setEditingOffer(offer);
    setOfferLender(offer.lender_name);
    setOfferPrincipal(String(offer.principal));
    setOfferRate(String(offer.annual_interest_rate));
    setOfferTenure(offer.tenure_months);
    setOfferProcFee(String(offer.processing_fee));
    setOfferDocFee(String(offer.stamp_duty_or_doc || 0));
    setOfferNote(offer.foreclosure_note || '');
    setIsOfferModalOpen(true);
  };

  const handleSaveOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerLender.trim()) return;
    const payload = {
      lender_name: offerLender.trim(),
      principal: Math.max(1000, parseFloat(offerPrincipal) || 0),
      annual_interest_rate: Math.max(0, parseFloat(offerRate) || 0),
      tenure_months: Math.max(1, offerTenure),
      processing_fee: Math.max(0, parseFloat(offerProcFee) || 0),
      stamp_duty_or_doc: Math.max(0, parseFloat(offerDocFee) || 0),
      foreclosure_note: offerNote.trim() || undefined,
    };
    if (editingOffer) {
      updateLoanOffer(editingOffer.id, payload);
      if (editingOffer.is_selected) {
        updateLoanPlan({
          lender_name: payload.lender_name,
          principal: payload.principal,
          annual_interest_rate: payload.annual_interest_rate,
          tenure_months: payload.tenure_months,
          processing_fee: payload.processing_fee + payload.stamp_duty_or_doc,
        });
      }
    } else {
      addLoanOffer({ ...payload, is_selected: false });
    }
    setIsOfferModalOpen(false);
  };

  const { emi, totalInterest, totalRepayment, totalCostOfPurchase, amortizationSchedule } = loanCalculation;

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
      <PageHeader
        title="Loan Comparison & EMI"
        subtitle="Compare banks side-by-side & pick lowest total cost"
        icon={<Calculator className="w-4 h-4" />}
        right={
          <div className="flex items-center gap-1.5">
            <Button variant="primary" size="sm" onClick={openAddOfferModal} icon={<Plus className="w-4 h-4 stroke-[3]" />}>
              Bank
            </Button>
            <button
              onClick={handleResetExample}
              title="Reset"
              className="w-9 h-9 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#133B6B] hover:border-[#133B6B]/40 active:scale-95 transition-all tap-highlight shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        }
      />

      {/* Unified Hunter 350 Tank EMI Hero Card */}
      <HunterHeroCard
        footer={
          <div className="grid grid-cols-3 divide-x divide-white/15">
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase">Interest</p>
              <p className="text-xs font-bold font-mono text-[#FFC700] mt-0.5">{formatINR(totalInterest)}</p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase">Total Loan</p>
              <p className="text-xs font-bold font-mono text-white mt-0.5">{formatINR(totalRepayment)}</p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase">Total Cost</p>
              <p className="text-xs font-bold font-mono text-white mt-0.5">{formatINR(totalCostOfPurchase)}</p>
            </div>
          </div>
        }
      >
        <div className="px-5 pt-4 pb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold text-white/75 uppercase tracking-wider">
              {loanPlan.lender_name || 'Selected EMI Plan'}
            </p>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 text-white border border-white/20">
              Principal {formatINR(principal)}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-3xl font-black font-mono text-[#FFC700]">{formatINR(emi)}</span>
            <span className="text-xs text-white/75">/month</span>
          </div>
          <p className="text-xs text-white/75 mt-1">
            {tenure} months @ {rate}% p.a. (incl. {formatINR(processingFee)} fees)
          </p>
        </div>
      </HunterHeroCard>

      {/* Switcher Tabs: Multi-Bank Comparison vs Custom Calculator */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-white border border-slate-200 rounded-2xl shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('compare')}
          className={`py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'compare' ? 'bg-[#133B6B] text-[#FFC700] shadow-sm' : 'text-slate-600'
          }`}
        >
          Compare Banks ({evaluatedOffers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('calculator')}
          className={`py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'calculator' ? 'bg-[#133B6B] text-[#FFC700] shadow-sm' : 'text-slate-600'
          }`}
        >
          Custom EMI & Schedule
        </button>
      </div>

      {/* TAB 1: BANK LOAN COMPARISON */}
      {activeTab === 'compare' && (
        <div className="space-y-4">
          {/* Dynamic Principal Sync Banner */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-card flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#102A4C]">
                Est. Gap After Savings: {formatINR(suggestedLoanNeed)}
              </p>
              <p className="text-[10px] text-slate-500">
                On-Road {formatINR(expenditureSummary.estimatedOnRoad)} − Fund {formatINR(metrics.currentBalance)}
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<RefreshCw className="w-3 h-3" />}
              onClick={syncSuggestedPrincipalToAll}
            >
              Sync All
            </Button>
          </div>

          {/* Side-by-Side Comparison Chart */}
          {chartData.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-card">
              <h3 className="text-xs font-bold text-[#102A4C] mb-2">
                Principal vs Interest + Fees Comparison
              </h3>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F7" />
                    <XAxis dataKey="name" stroke="#4D617C" fontSize={10} />
                    <YAxis stroke="#4D617C" fontSize={10} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#DCE3ED',
                        borderRadius: '14px',
                        color: '#102A4C',
                        fontSize: '12px',
                      }}
                      formatter={(val: any) => formatINR(val)}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="principal" stackId="a" fill="#133B6B" name="Principal" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="interestAndFees" stackId="a" fill="#E85D1A" name="Interest + Fees" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Bank Offer Comparison Cards */}
          <div className="space-y-3">
            {evaluatedOffers.map((item) => {
              const { offer } = item;
              const isCheapest = cheapestTotal?.offer.id === offer.id;
              const isLowestEmi = lowestEmiId === offer.id;
              const extraCost = cheapestTotal ? item.totalCostOfPurchase - cheapestTotal.totalCostOfPurchase : 0;

              return (
                <div
                  key={offer.id}
                  className={`bg-white border rounded-3xl p-4 shadow-card space-y-3 ${
                    offer.is_selected ? 'border-[#133B6B] ring-1 ring-[#133B6B]/25' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Building2 className="w-4 h-4 text-[#133B6B] shrink-0" />
                        <h4 className="text-sm font-bold text-[#102A4C] truncate">{offer.lender_name}</h4>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1">
                        {isCheapest && (
                          <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#FFC700] text-[#133B6B] inline-flex items-center gap-0.5">
                            <Award className="w-2.5 h-2.5" /> Best Total Cost
                          </span>
                        )}
                        {isLowestEmi && (
                          <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#EDF2F9] text-[#133B6B] border border-[#133B6B]/25">
                            Lowest EMI
                          </span>
                        )}
                        {offer.is_selected && (
                          <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#133B6B] text-white">
                            Active Plan ✓
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-lg font-black font-mono text-[#133B6B]">
                        {formatINR(item.emi)}
                        <span className="text-[10px] font-normal text-slate-500">/mo</span>
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500">
                        {offer.annual_interest_rate}% · {offer.tenure_months}m
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Interest</span>
                      <span className="font-mono font-bold text-[#E85D1A]">{formatINR(item.totalInterest)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Proc + Doc</span>
                      <span className="font-mono font-bold text-[#102A4C]">{formatINR(item.totalFees)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Total Cost</span>
                      <span className="font-mono font-bold text-[#133B6B]">
                        {formatINR(item.totalCostOfPurchase)}
                      </span>
                    </div>
                  </div>

                  {extraCost > 0 ? (
                    <p className="text-[11px] font-semibold text-[#D93829] bg-[#FFF1EF] px-2.5 py-1 rounded-xl">
                      +{formatINR(extraCost)} costlier than {cheapestTotal?.offer.lender_name}
                    </p>
                  ) : (
                    <p className="text-[11px] font-semibold text-[#133B6B] bg-[#EDF2F9] px-2.5 py-1 rounded-xl">
                      Most economical finance option ({formatINR(offer.principal)} loan)
                    </p>
                  )}

                  {offer.foreclosure_note && (
                    <p className="text-[10px] text-slate-500">{offer.foreclosure_note}</p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                    <Button
                      type="button"
                      variant={offer.is_selected ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={() => selectLoanOffer(offer.id)}
                      icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    >
                      {offer.is_selected ? 'Selected' : 'Use This Loan'}
                    </Button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditOfferModal(offer)}
                        className="text-slate-500 hover:text-[#133B6B] p-1.5 rounded-lg border border-slate-200"
                        title="Edit Lender Offer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {loanOffers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteLoanOffer(offer.id)}
                          className="text-slate-400 hover:text-[#D93829] p-1.5 rounded-lg border border-slate-200"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM EMI CALCULATOR & AMORTIZATION SCHEDULE */}
      {activeTab === 'calculator' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 space-y-4 shadow-card">
            <h3 className="text-sm font-bold text-slate-900">Loan Parameters</h3>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Principal Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-[#133B6B] font-bold">
                  ₹
                </span>
                <input
                  type="number"
                  value={principal}
                  onChange={(e) => handleUpdate({ principal: Number(e.target.value) || 0 })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-8 pr-4 py-3 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#133B6B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Annual Interest Rate (% p.a.)
              </label>
              <input
                type="number"
                step="0.1"
                value={rate}
                onChange={(e) => handleUpdate({ annual_interest_rate: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Tenure ({tenure} Months / {(tenure / 12).toFixed(1)} Yrs)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_TENURES.map((months) => (
                  <button
                    key={months}
                    type="button"
                    onClick={() => handleUpdate({ tenure_months: months })}
                    className={`py-2.5 rounded-2xl text-xs font-mono font-bold transition-all tap-highlight ${
                      tenure === months
                        ? 'bg-[#133B6B] text-[#FFC700] shadow-sm'
                        : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {months} Mo
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Processing Fee / Documentation (₹)
              </label>
              <input
                type="number"
                value={processingFee}
                onChange={(e) => handleUpdate({ processing_fee: Number(e.target.value) || 0 })}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 space-y-3 shadow-card">
            <h3 className="text-sm font-bold text-slate-900">Monthly Repayment Schedule</h3>
            <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
              {amortizationSchedule.slice(0, 12).map((row) => (
                <div key={row.month} className="flex items-center justify-between py-2 border-b border-slate-100 text-xs font-mono">
                  <span className="text-slate-600">Month {row.month}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[#133B6B] font-bold">P: {formatINR(row.principalPayment)}</span>
                    <span className="text-[#E85D1A] font-bold">I: {formatINR(row.interestPayment)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Bank Loan Offer */}
      <Modal
        isOpen={isOfferModalOpen}
        onClose={() => setIsOfferModalOpen(false)}
        title={editingOffer ? `Edit ${editingOffer.lender_name}` : 'Add Bank / NBFC Loan Offer'}
        subtitle="Compare ROI, fees, tenure & total cost side-by-side"
      >
        <form onSubmit={handleSaveOffer} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Bank / Lender Name *</label>
            <input
              type="text"
              required
              value={offerLender}
              onChange={(e) => setOfferLender(e.target.value)}
              placeholder="e.g. Axis Bank Two-Wheeler"
              className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-[#133B6B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Principal (₹)</label>
              <input
                type="number"
                required
                min={1000}
                value={offerPrincipal}
                onChange={(e) => setOfferPrincipal(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Interest Rate (% p.a.)</label>
              <input
                type="number"
                step="0.05"
                required
                value={offerRate}
                onChange={(e) => setOfferRate(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-sm font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tenure (Months)</label>
            <div className="grid grid-cols-4 gap-1.5">
              {PRESET_TENURES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setOfferTenure(m)}
                  className={`py-2 rounded-xl text-xs font-mono font-bold border ${
                    offerTenure === m ? 'bg-[#133B6B] text-[#FFC700] border-[#133B6B]' : 'bg-[#F6F7FA] text-slate-700 border-slate-200'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Processing Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={offerProcFee}
                onChange={(e) => setOfferProcFee(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Doc / Stamp (₹)</label>
              <input
                type="number"
                min={0}
                value={offerDocFee}
                onChange={(e) => setOfferDocFee(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Foreclosure / Offer Notes</label>
            <input
              type="text"
              value={offerNote}
              onChange={(e) => setOfferNote(e.target.value)}
              placeholder="e.g. Zero foreclosure after 12 months"
              className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsOfferModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              {editingOffer ? 'Update Offer' : 'Add Bank Offer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
