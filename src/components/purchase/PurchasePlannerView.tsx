import React, { useState, useMemo, useEffect } from 'react';
import {
  CheckCircle2,
  Building2,
  ShoppingBag,
  FileBadge2,
  UserCheck,
  Calendar,
  Flag,
  Plus,
  Pencil,
  Trash2,
  Save,
  IndianRupee,
  Calculator,
} from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import {
  BOOKING_MILESTONE_TYPES,
  DELIVERY_STAGES,
} from '../../lib/constants';
import { formatINR, formatPercent, formatDate, getTodayString } from '../../lib/formatters';
import {
  BookingMilestoneItem,
  BookingMilestoneType,
  DeliveryStage,
} from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { PageHeader } from '../common/PageHeader';
import { HunterHeroCard } from '../common/HunterHeroCard';

type HubTab = 'booking' | 'milestones' | 'onroad';

export const PurchasePlannerView: React.FC = () => {
  const {
    goal,
    metrics,
    accessories,
    toggleAccessory,
    setActivePage,
    bookingDetails,
    updateBookingDetails,
    bookingMilestones,
    addBookingMilestone,
    updateBookingMilestone,
    deleteBookingMilestone,
    expenditureSummary,
    dealerQuotes,
    loanOffers,
    loanPlan,
  } = useHunter();

  const [activeTab, setActiveTab] = useState<HubTab>('booking');

  // On-Road Price Builder State
  const [exShowroom, setExShowroom] = useState<number>(169656);
  const [rto, setRto] = useState<number>(21500);
  const [insurance, setInsurance] = useState<number>(11450);
  const [warranty, setWarranty] = useState<number>(3200);
  const [rsa, setRsa] = useState<number>(1499);
  const [otherCharges, setOtherCharges] = useState<number>(1800);

  // Booking Details Form State
  const [isBooked, setIsBooked] = useState<boolean>(bookingDetails.is_booked);
  const [bookingId, setBookingId] = useState<string>(bookingDetails.booking_id);
  const [bookingDate, setBookingDate] = useState<string>(bookingDetails.booking_date);
  const [deliveryDate, setDeliveryDate] = useState<string>(bookingDetails.delivery_date);
  const [bookedInName, setBookedInName] = useState<string>(bookingDetails.booked_in_name);
  const [coOwner, setCoOwner] = useState<string>(bookingDetails.co_owner_or_guardian || '');
  const [contactNumber, setContactNumber] = useState<string>(bookingDetails.contact_number || '');
  const [dealerName, setDealerName] = useState<string>(bookingDetails.dealer_name);
  const [dealerLocation, setDealerLocation] = useState<string>(bookingDetails.dealer_location);
  const [salesExec, setSalesExec] = useState<string>(bookingDetails.sales_executive || '');
  const [variant, setVariant] = useState<string>(bookingDetails.variant);
  const [colour, setColour] = useState<string>(bookingDetails.colour);
  const [bookingTokenPaid, setBookingTokenPaid] = useState<string>(
    String(bookingDetails.booking_amount_paid || 0)
  );
  const [estimatedOnRoad, setEstimatedOnRoad] = useState<string>(
    String(bookingDetails.estimated_on_road || 210756)
  );
  const [vin, setVin] = useState<string>(bookingDetails.chassis_or_vin || '');
  const [deliveryStage, setDeliveryStage] = useState<DeliveryStage>(bookingDetails.delivery_stage);
  const [bookingNotes, setBookingNotes] = useState<string>(bookingDetails.notes || '');
  const [bookingSavedMsg, setBookingSavedMsg] = useState<string>('');

  // Milestone Modal State (Add / Edit)
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<BookingMilestoneItem | null>(null);
  const [msType, setMsType] = useState<BookingMilestoneType>('Down Payment');
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState(getTodayString());
  const [msAmount, setMsAmount] = useState('');
  const [msStatus, setMsStatus] = useState<'completed' | 'upcoming'>('completed');
  const [msRefId, setMsRefId] = useState('');
  const [msPaidBy, setMsPaidBy] = useState(bookingDetails.booked_in_name || 'Leena Mundhada');
  const [msNote, setMsNote] = useState('');
  const [msLogToLedger, setMsLogToLedger] = useState(false);
  const [milestoneFilter, setMilestoneFilter] = useState<'all' | BookingMilestoneType>('all');

  useEffect(() => {
    setIsBooked(bookingDetails.is_booked);
    setBookingId(bookingDetails.booking_id);
    setBookingDate(bookingDetails.booking_date);
    setDeliveryDate(bookingDetails.delivery_date);
    setBookedInName(bookingDetails.booked_in_name);
    setCoOwner(bookingDetails.co_owner_or_guardian || '');
    setContactNumber(bookingDetails.contact_number || '');
    setDealerName(bookingDetails.dealer_name);
    setDealerLocation(bookingDetails.dealer_location);
    setSalesExec(bookingDetails.sales_executive || '');
    setVariant(bookingDetails.variant);
    setColour(bookingDetails.colour);
    setBookingTokenPaid(String(bookingDetails.booking_amount_paid || 0));
    setEstimatedOnRoad(String(bookingDetails.estimated_on_road || 210756));
    setVin(bookingDetails.chassis_or_vin || '');
    setDeliveryStage(bookingDetails.delivery_stage);
    setBookingNotes(bookingDetails.notes || '');
  }, [bookingDetails]);

  const preferredQuote = dealerQuotes.find((q) => q.is_preferred) || dealerQuotes[0];
  const selectedOffer = loanOffers.find((o) => o.is_selected);
  const activeLoanPrincipal = selectedOffer ? selectedOffer.principal : loanPlan.principal;

  const selectedAccessories = useMemo(() => accessories.filter((a) => a.selected), [accessories]);
  const accessoriesTotal = useMemo(
    () => selectedAccessories.reduce((sum, a) => sum + a.price, 0),
    [selectedAccessories]
  );

  const totalOnRoadPrice = useMemo(
    () =>
      (Number(exShowroom) || 0) +
      (Number(rto) || 0) +
      (Number(insurance) || 0) +
      (Number(warranty) || 0) +
      (Number(rsa) || 0) +
      (Number(otherCharges) || 0) +
      accessoriesTotal,
    [exShowroom, rto, insurance, warranty, rsa, otherCharges, accessoriesTotal]
  );

  const fundProgress =
    goal.target_amount > 0 ? Math.min(100, Math.max(0, (metrics.currentBalance / goal.target_amount) * 100)) : 0;

  const currentStageLabel =
    DELIVERY_STAGES.find((s) => s.id === bookingDetails.delivery_stage)?.short || 'Planning';

  const handleSaveBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const tokenAmt = Math.max(0, parseFloat(bookingTokenPaid) || 0);
    const onRoadAmt = Math.max(0, parseFloat(estimatedOnRoad) || totalOnRoadPrice);
    const stageToSave: DeliveryStage =
      isBooked && deliveryStage === 'planning' ? 'booked' : deliveryStage;

    updateBookingDetails({
      is_booked: isBooked,
      booking_id: bookingId.trim(),
      booking_date: bookingDate,
      delivery_date: deliveryDate,
      booked_in_name: bookedInName.trim() || 'Leena Mundhada',
      co_owner_or_guardian: coOwner.trim() || undefined,
      contact_number: contactNumber.trim() || undefined,
      dealer_name: dealerName.trim(),
      dealer_location: dealerLocation.trim(),
      sales_executive: salesExec.trim() || undefined,
      variant: variant.trim(),
      colour: colour.trim(),
      booking_amount_paid: tokenAmt,
      estimated_on_road: onRoadAmt,
      chassis_or_vin: vin.trim() || undefined,
      delivery_stage: stageToSave,
      notes: bookingNotes.trim() || undefined,
    });
    setBookingSavedMsg('Booking & Delivery details saved!');
    setTimeout(() => setBookingSavedMsg(''), 3000);
  };

  const openAddMilestoneModal = () => {
    setEditingMilestone(null);
    setMsType('Down Payment');
    setMsTitle('');
    setMsDate(getTodayString());
    setMsAmount('');
    setMsStatus('completed');
    setMsRefId(bookingDetails.booking_id || '');
    setMsPaidBy(bookingDetails.booked_in_name || 'Leena Mundhada');
    setMsNote('');
    setMsLogToLedger(false);
    setIsMilestoneModalOpen(true);
  };

  const openEditMilestoneModal = (item: BookingMilestoneItem) => {
    setEditingMilestone(item);
    setMsType(item.milestone_type);
    setMsTitle(item.title);
    setMsDate(item.milestone_date);
    setMsAmount(String(item.amount || 0));
    setMsStatus(item.status);
    setMsRefId(item.reference_id || '');
    setMsPaidBy(item.paid_by || bookingDetails.booked_in_name || '');
    setMsNote(item.note || '');
    setMsLogToLedger(false);
    setIsMilestoneModalOpen(true);
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, parseFloat(msAmount) || 0);
    if (!msTitle.trim()) return;

    if (editingMilestone) {
      updateBookingMilestone(editingMilestone.id, {
        milestone_type: msType,
        title: msTitle.trim(),
        milestone_date: msDate,
        amount: amt,
        status: msStatus,
        reference_id: msRefId.trim() || undefined,
        paid_by: msPaidBy.trim() || undefined,
        note: msNote.trim() || undefined,
      });
    } else {
      await addBookingMilestone(
        {
          milestone_type: msType,
          title: msTitle.trim(),
          milestone_date: msDate,
          amount: amt,
          status: msStatus,
          reference_id: msRefId.trim() || undefined,
          paid_by: msPaidBy.trim() || undefined,
          note: msNote.trim() || undefined,
        },
        msLogToLedger
      );
    }
    setIsMilestoneModalOpen(false);
  };

  const visibleMilestones = useMemo(() => {
    const list =
      milestoneFilter === 'all'
        ? bookingMilestones
        : bookingMilestones.filter((m) => m.milestone_type === milestoneFilter);
    return [...list].sort((a, b) => a.milestone_date.localeCompare(b.milestone_date));
  }, [bookingMilestones, milestoneFilter]);

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
      <PageHeader
        title="Booking & Purchase Hub"
        subtitle="Booking ID, dates, milestone types & total expenditure"
        icon={<ShoppingBag className="w-4 h-4" />}
        right={
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActivePage('loan-calculator')}
              icon={<Calculator className="w-3.5 h-3.5" />}
            >
              Loans
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setActivePage('dealer-comparison')}
              icon={<Building2 className="w-3.5 h-3.5" />}
            >
              Dealers
            </Button>
          </div>
        }
      />

      {/* Unified Hunter 350 Tank Booking & Expenditure Hero Card */}
      <HunterHeroCard
        footer={
          <div className="grid grid-cols-3 divide-x divide-white/15">
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Est. On-Road</p>
              <p className="text-xs font-bold font-mono text-white">
                {formatINR(expenditureSummary.estimatedOnRoad)}
              </p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-[#FFC700] uppercase tracking-wide mb-0.5">Loan Applied</p>
              <p className="text-xs font-bold font-mono text-[#FFC700]">{formatINR(activeLoanPrincipal)}</p>
            </div>
            <div className="px-3 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Due @ Delivery</p>
              <p className="text-xs font-bold font-mono text-white">
                {formatINR(expenditureSummary.cashNeededAtDelivery)}
              </p>
            </div>
          </div>
        }
      >
        <div className="px-5 pt-4 pb-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold text-white/75 uppercase tracking-wider">
                Total Expenditure Toward Booking
              </p>
              <div className="text-3xl font-black font-mono text-[#FFC700] mt-0.5">
                {formatINR(expenditureSummary.totalExpenditureTowardBooking)}
              </div>
            </div>
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-[#FFC700] text-[#133B6B] shrink-0">
              {currentStageLabel}
            </span>
          </div>

          {/* Live Booking Passport Strip */}
          <div className="p-2.5 rounded-2xl bg-white/10 border border-white/15 text-[11px] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-white truncate">
                ID: <span className="font-mono text-[#FFC700]">{bookingDetails.booking_id || 'Not Assigned'}</span>
              </span>
              <span className="text-white/90 font-semibold truncate">
                Owner: {bookingDetails.booked_in_name || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] text-white/80">
              <span>Booked: {formatDate(bookingDetails.booking_date, 'medium')}</span>
              <span className="font-semibold text-[#FFC700]">
                Delivery: {formatDate(bookingDetails.delivery_date, 'medium')} ({expenditureSummary.daysToDelivery}d)
              </span>
            </div>
          </div>
        </div>
      </HunterHeroCard>

      {/* Segmented Hub Navigation Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-white border border-slate-200 rounded-2xl shadow-sm">
        {(
          [
            { id: 'booking', label: 'Booking Info' },
            { id: 'milestones', label: `Milestones (${bookingMilestones.length})` },
            { id: 'onroad', label: 'On-Road & Gear' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all tap-highlight ${
              activeTab === t.id
                ? 'bg-[#133B6B] text-[#FFC700] shadow-sm'
                : 'text-slate-600 hover:text-[#133B6B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BOOKING DETAILS, ID, BOOKED NAME & DELIVERY DATE */}
      {activeTab === 'booking' && (
        <form onSubmit={handleSaveBooking} className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4 shadow-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#EDF2F9] border border-[#133B6B]/15 text-[#133B6B] flex items-center justify-center">
                <FileBadge2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#102A4C]">Booking & Delivery Details</h3>
                <p className="text-[11px] text-slate-500">Booking ID, owner name, booking & delivery dates</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !isBooked;
                setIsBooked(next);
                if (next && deliveryStage === 'planning') setDeliveryStage('booked');
                if (!next && deliveryStage === 'booked') setDeliveryStage('planning');
              }}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                isBooked
                  ? 'bg-[#133B6B] text-[#FFC700] border-[#133B6B]'
                  : 'bg-[#F6F7FA] text-slate-600 border-slate-200'
              }`}
            >
              {isBooked ? 'Booked ✓' : 'Mark Booked'}
            </button>
          </div>

          {/* Delivery Stage Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Current Stage
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {DELIVERY_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setDeliveryStage(st.id);
                    if (st.id !== 'planning') setIsBooked(true);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all ${
                    deliveryStage === st.id
                      ? 'bg-[#133B6B] text-white border-[#133B6B]'
                      : 'bg-[#F6F7FA] text-slate-600 border-slate-200'
                  }`}
                >
                  {st.short}
                </button>
              ))}
            </div>
          </div>

          {/* Booking ID & Initial Token */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Booking ID / Receipt No.
              </label>
              <input
                type="text"
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                placeholder="e.g. RE-MUM-2026-4410"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono font-bold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Booking Token Paid (₹)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={bookingTokenPaid}
                onChange={(e) => setBookingTokenPaid(e.target.value)}
                placeholder="5000"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono font-bold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>
          </div>

          {/* Kiske Naam Pe Book Ki & Co-Owner */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
                <UserCheck className="w-3 h-3 text-[#133B6B]" /> Booked In Name *
              </label>
              <input
                type="text"
                required
                value={bookedInName}
                onChange={(e) => setBookedInName(e.target.value)}
                placeholder="e.g. Leena Mundhada"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Co-Owner / Guardian
              </label>
              <input
                type="text"
                value={coOwner}
                onChange={(e) => setCoOwner(e.target.value)}
                placeholder="Optional family name"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>
          </div>

          {/* Booking Date (Kab ki) & Expected Delivery Date */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Booking Date (Kab Ki)
              </label>
              <input
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-semibold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Delivery Date *
              </label>
              <input
                type="date"
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-semibold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>
          </div>

          {/* Timeline Insight Pill */}
          <div className="p-3 rounded-2xl bg-[#EDF2F9] border border-[#133B6B]/20 flex items-center justify-between text-[11px] text-[#133B6B] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Wait Window: {expenditureSummary.totalLeadDaysBookingToDelivery}d total
            </span>
            <span className="font-mono font-bold">
              {isBooked ? `${expenditureSummary.daysSinceBooking}d booked · ` : ''}
              {expenditureSummary.daysToDelivery}d to delivery
            </span>
          </div>

          {/* Dealer & Location */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Showroom / Dealer</label>
              <input
                type="text"
                value={dealerName}
                onChange={(e) => setDealerName(e.target.value)}
                placeholder="Speed Motors RE"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-[#102A4C]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">City / Branch</label>
              <input
                type="text"
                value={dealerLocation}
                onChange={(e) => setDealerLocation(e.target.value)}
                placeholder="Mumbai"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-[#102A4C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Executive / Phone</label>
              <input
                type="text"
                value={salesExec || contactNumber}
                onChange={(e) => {
                  setSalesExec(e.target.value);
                  setContactNumber(e.target.value);
                }}
                placeholder="Sales contact & no."
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-[#102A4C]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Est. On-Road (₹)</label>
              <input
                type="number"
                value={estimatedOnRoad}
                onChange={(e) => setEstimatedOnRoad(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono font-bold text-[#102A4C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Variant</label>
              <input
                type="text"
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-xl px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Colour</label>
              <input
                type="text"
                value={colour}
                onChange={(e) => setColour(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-xl px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">VIN / Chassis</label>
              <input
                type="text"
                value={vin}
                onChange={(e) => setVin(e.target.value)}
                placeholder="Allotted VIN"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Booking Remarks</label>
            <input
              type="text"
              value={bookingNotes}
              onChange={(e) => setBookingNotes(e.target.value)}
              placeholder="Freebies, helmet promised, billing notes..."
              className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs"
            />
          </div>

          <div className="flex items-center justify-between pt-1 gap-2">
            {bookingSavedMsg ? (
              <span className="text-xs font-bold text-[#133B6B]">{bookingSavedMsg}</span>
            ) : preferredQuote ? (
              <button
                type="button"
                onClick={() => {
                  setDealerName(preferredQuote.dealer_name);
                  setDealerLocation(preferredQuote.location);
                  setEstimatedOnRoad(String(preferredQuote.on_road_price));
                  setBookingTokenPaid(String(preferredQuote.booking_amount));
                }}
                className="text-[11px] font-bold text-[#133B6B] hover:underline text-left"
              >
                Import Selected Dealer ({formatINR(preferredQuote.on_road_price)})
              </button>
            ) : (
              <span />
            )}

            <Button type="submit" variant="primary" size="md" icon={<Save className="w-4 h-4" />}>
              Save Booking
            </Button>
          </div>
        </form>
      )}

      {/* TAB 2: MILESTONE TYPE & TOTAL EXPENDITURE TOWARD BOOKING */}
      {activeTab === 'milestones' && (
        <div className="space-y-4">
          {/* Expenditure Breakdown Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#EDF2F9] border border-[#133B6B]/15 text-[#133B6B] flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#102A4C]">Expenditure Breakdown</h3>
                  <p className="text-[11px] text-slate-500">Ledger bike expenses + Booking milestones</p>
                </div>
              </div>
              <span className="text-sm font-black font-mono text-[#133B6B]">
                {formatINR(expenditureSummary.totalExpenditureTowardBooking)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-2xl bg-[#EDF2F9] border border-[#133B6B]/15">
                <p className="text-[9px] font-bold text-slate-500 uppercase">Ledger Spends</p>
                <p className="text-xs font-black font-mono text-[#133B6B] mt-0.5">
                  {formatINR(expenditureSummary.ledgerBikeWithdrawals)}
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#FFF8DB] border border-[#FFC700]/60">
                <p className="text-[9px] font-bold text-slate-600 uppercase">Direct Booking</p>
                <p className="text-xs font-black font-mono text-[#102A4C] mt-0.5">
                  {formatINR(expenditureSummary.directBookingSpend)}
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#FFF4EC] border border-[#E85D1A]/25">
                <p className="text-[9px] font-bold text-slate-600 uppercase">Upcoming Due</p>
                <p className="text-xs font-black font-mono text-[#BE4810] mt-0.5">
                  {formatINR(expenditureSummary.upcomingScheduledAmount)}
                </p>
              </div>
            </div>

            {expenditureSummary.byCategory.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {expenditureSummary.byCategory.map((cat) => {
                  const pct =
                    expenditureSummary.totalExpenditureTowardBooking > 0
                      ? Math.round((cat.amount / expenditureSummary.totalExpenditureTowardBooking) * 100)
                      : 0;
                  return (
                    <div key={cat.label} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-[#102A4C]">{cat.label}</span>
                        <span className="font-mono font-bold text-[#133B6B]">
                          {formatINR(cat.amount)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#133B6B] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Milestones List Header + Filter + Add */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#102A4C] flex items-center gap-1.5">
              <Flag className="w-4 h-4 text-[#133B6B]" />
              Purchase Milestone Types
            </h3>
            <Button
              variant="primary"
              size="sm"
              onClick={openAddMilestoneModal}
              icon={<Plus className="w-4 h-4 stroke-[3]" />}
            >
              Add Milestone
            </Button>
          </div>

          {/* Milestone Type Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setMilestoneFilter('all')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border ${
                milestoneFilter === 'all'
                  ? 'bg-[#133B6B] text-white border-[#133B6B]'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              All ({bookingMilestones.length})
            </button>
            {BOOKING_MILESTONE_TYPES.map((tp) => {
              const count = bookingMilestones.filter((m) => m.milestone_type === tp).length;
              if (count === 0) return null;
              return (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setMilestoneFilter(tp)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border ${
                    milestoneFilter === tp
                      ? 'bg-[#133B6B] text-[#FFC700] border-[#133B6B]'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {tp} ({count})
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {visibleMilestones.map((m) => {
              const isDone = m.status === 'completed';
              return (
                <div
                  key={m.id}
                  className={`bg-white border rounded-2xl p-4 shadow-card space-y-2 ${
                    isDone ? 'border-[#133B6B]/25' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#FFF8DB] text-[#133B6B] border border-[#FFC700] inline-block mb-1">
                        {m.milestone_type}
                      </span>
                      <p className="text-sm font-bold text-[#102A4C]">{m.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {formatDate(m.milestone_date, 'medium')}
                        {m.paid_by ? ` · By: ${m.paid_by}` : ''}
                        {m.reference_id ? ` · ID: ${m.reference_id}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-black font-mono text-[#133B6B]">
                        {m.amount > 0 ? formatINR(m.amount) : 'Checkpoint'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          updateBookingMilestone(m.id, {
                            status: isDone ? 'upcoming' : 'completed',
                          })
                        }
                        className={`mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isDone
                            ? 'bg-[#EDF2F9] text-[#133B6B] border-[#133B6B]/25'
                            : 'bg-[#FFF4EC] text-[#E85D1A] border-[#E85D1A]/30'
                        }`}
                      >
                        {isDone ? 'Completed ✓' : 'Mark Done'}
                      </button>
                    </div>
                  </div>

                  {m.note && (
                    <p className="text-[11px] text-slate-600 bg-[#F6F7FA] rounded-xl px-3 py-1.5">
                      {m.note}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-400">
                      {m.linked_transaction_id ? 'Linked to Savings Ledger ✓' : 'Direct Booking Record'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditMilestoneModal(m)}
                        className="text-slate-500 hover:text-[#133B6B] font-semibold flex items-center gap-1"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBookingMilestone(m.id)}
                        className="text-slate-400 hover:text-[#D93829] font-semibold flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ON-ROAD BREAKDOWN & GENUINE ACCESSORIES */}
      {activeTab === 'onroad' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 space-y-3 shadow-card">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">On-Road Price Components</h3>
                <p className="text-[11px] text-slate-500">
                  Fund Progress: {formatPercent(fundProgress)} towards down payment
                </p>
              </div>
              <span className="text-sm font-black font-mono text-[#133B6B]">
                {formatINR(totalOnRoadPrice)}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Ex-Showroom Price (₹)
              </label>
              <input
                type="number"
                value={exShowroom}
                onChange={(e) => setExShowroom(Number(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-[#133B6B]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  RTO & Tax (₹)
                </label>
                <input
                  type="number"
                  value={rto}
                  onChange={(e) => setRto(Number(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Insurance (₹)
                </label>
                <input
                  type="number"
                  value={insurance}
                  onChange={(e) => setInsurance(Number(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-mono font-bold text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Warranty</label>
                <input
                  type="number"
                  value={warranty}
                  onChange={(e) => setWarranty(Number(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">RSA</label>
                <input
                  type="number"
                  value={rsa}
                  onChange={(e) => setRsa(Number(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Other</label>
                <input
                  type="number"
                  value={otherCharges}
                  onChange={(e) => setOtherCharges(Number(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setEstimatedOnRoad(String(totalOnRoadPrice));
                  updateBookingDetails({ estimated_on_road: totalOnRoadPrice });
                }}
              >
                Sync {formatINR(totalOnRoadPrice)} to Booking
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="flex-1"
                onClick={() => setActivePage('loan-calculator')}
              >
                Compare Loans →
              </Button>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-3xl p-5 space-y-3 shadow-card">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Genuine Accessories</h3>
              <span className="text-xs font-mono font-bold text-[#133B6B]">{formatINR(accessoriesTotal)}</span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {accessories.map((acc) => (
                <div
                  key={acc.id}
                  onClick={() => toggleAccessory(acc.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between tap-highlight ${
                    acc.selected
                      ? 'bg-[#EDF2F9] border-[#133B6B]/30'
                      : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                        acc.selected ? 'bg-[#133B6B] border-[#133B6B] text-[#FFC700]' : 'border-slate-300'
                      }`}
                    >
                      {acc.selected && <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{acc.name}</p>
                      <span className="text-[10px] text-slate-500">
                        {acc.isMandatory ? 'Recommended Protection' : 'Optional'}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-xs text-[#133B6B]">{formatINR(acc.price)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Purchase Milestone Type */}
      <Modal
        isOpen={isMilestoneModalOpen}
        onClose={() => setIsMilestoneModalOpen(false)}
        title={editingMilestone ? 'Edit Booking Milestone' : 'Add Purchase Milestone'}
        subtitle="Select Milestone Type, Booking/Receipt ID, Buyer Name & Amount"
      >
        <form onSubmit={handleSaveMilestone} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Milestone Type *
            </label>
            <select
              value={msType}
              onChange={(e) => setMsType(e.target.value as BookingMilestoneType)}
              className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-[#102A4C] focus:outline-none focus:border-[#133B6B]"
            >
              {BOOKING_MILESTONE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Milestone Title *
            </label>
            <input
              type="text"
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder={`e.g. ${msType} Payment`}
              className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:border-[#133B6B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Amount (₹)</label>
              <input
                type="number"
                min={0}
                step="any"
                value={msAmount}
                onChange={(e) => setMsAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Date *</label>
              <input
                type="date"
                required
                value={msDate}
                onChange={(e) => setMsDate(e.target.value)}
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Receipt / Ref ID</label>
              <input
                type="text"
                value={msRefId}
                onChange={(e) => setMsRefId(e.target.value)}
                placeholder="Receipt / UTR / ID"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">In Name Of</label>
              <input
                type="text"
                value={msPaidBy}
                onChange={(e) => setMsPaidBy(e.target.value)}
                placeholder="Buyer name"
                className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Status</label>
            <div className="grid grid-cols-2 gap-2">
              {(['completed', 'upcoming'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMsStatus(st)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    msStatus === st
                      ? 'bg-[#133B6B] text-[#FFC700] border-[#133B6B]'
                      : 'bg-[#F6F7FA] text-slate-600 border-slate-200'
                  }`}
                >
                  {st === 'completed' ? 'Paid / Completed ✓' : 'Upcoming / Scheduled'}
                </button>
              ))}
            </div>
          </div>

          {!editingMilestone && msStatus === 'completed' && Number(msAmount) > 0 && (
            <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#EDF2F9] border border-[#133B6B]/20 cursor-pointer">
              <input
                type="checkbox"
                checked={msLogToLedger}
                onChange={(e) => setMsLogToLedger(e.target.checked)}
                className="mt-0.5 accent-[#133B6B]"
              />
              <span className="text-[11px] text-[#102A4C] leading-snug">
                Also log as Expense in Savings Ledger (linked safely so Total Expenditure never double-counts)
              </span>
            </label>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Notes</label>
            <input
              type="text"
              value={msNote}
              onChange={(e) => setMsNote(e.target.value)}
              placeholder="Optional remarks..."
              className="w-full bg-[#F6F7FA] border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsMilestoneModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              {editingMilestone ? 'Update Milestone' : 'Save Milestone'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
