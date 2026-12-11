import React, { useState, useMemo, useRef } from 'react';
import {
  Lock,
  Unlock,
  Eye,
  EyeOff,
  ShieldCheck,
  Plus,
  Search,
  BookOpen,
  Wallet,
  Clock,
  CheckCircle2,
  History,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  KeyRound,
  Download,
  Upload,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Phone,
  Calendar,
  MessageCircle,
  Link2,
  Pencil,
  Send,
} from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { BookEntry, BookMoneyMode } from '../../types';
import { formatINR, formatDate, getTodayString } from '../../lib/formatters';
import { maskPersonName, maskCurrency } from '../../lib/security';
import {
  normalizeWhatsAppPhone,
  buildWhatsAppReminderMessage,
  launchDirectWhatsApp,
} from '../../lib/whatsapp';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { PageHeader } from '../common/PageHeader';
import { HunterHeroCard } from '../common/HunterHeroCard';

export const CashBookView: React.FC = () => {
  const {
    metrics,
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
  } = useHunter();

  const today = getTodayString();
  const [filterTab, setFilterTab] = useState<'active' | 'overdue' | 'settled' | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // PIN Unlock State
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Add / Edit Book Entry Modal
  const [isGiveModalOpen, setIsGiveModalOpen] = useState(false);
  const [editingBookEntry, setEditingBookEntry] = useState<BookEntry | null>(null);
  const [personName, setPersonName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentLink, setPaymentLink] = useState('');
  const [reason, setReason] = useState('');
  const [giveAmount, setGiveAmount] = useState('');
  const [sourceMode, setSourceMode] = useState<BookMoneyMode>('Cash in Hand');
  const [givenDate, setGivenDate] = useState(today);
  const [dueDate, setDueDate] = useState('');
  const [giveError, setGiveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // WhatsApp Remind + Contact/Link Edit Modal
  const [remindModalTarget, setRemindModalTarget] = useState<BookEntry | null>(null);
  const [remindPhoneInput, setRemindPhoneInput] = useState('');
  const [remindLinkInput, setRemindLinkInput] = useState('');
  const [remindModalErr, setRemindModalErr] = useState('');
  const [isSendingWa, setIsSendingWa] = useState(false);

  // Default Payment Link / UPI Setup Modal
  const [isPayProfileModalOpen, setIsPayProfileModalOpen] = useState(false);
  const [profilePayeeName, setProfilePayeeName] = useState(bookPaymentProfile.payeeName);
  const [profileUpiId, setProfileUpiId] = useState(bookPaymentProfile.upiId);
  const [profileDefaultLink, setProfileDefaultLink] = useState(bookPaymentProfile.defaultPaymentLink);

  // Collect Recovery Modal
  const [recoverTarget, setRecoverTarget] = useState<BookEntry | null>(null);
  const [recoverAmount, setRecoverAmount] = useState('');
  const [recoverDate, setRecoverDate] = useState(today);
  const [recoverMode, setRecoverMode] = useState<BookMoneyMode>('Cash in Hand');
  const [recoverNote, setRecoverNote] = useState('');
  const [recoverError, setRecoverError] = useState('');

  // Top-up Modal
  const [topUpTarget, setTopUpTarget] = useState<BookEntry | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpNote, setTopUpNote] = useState('');
  const [topUpError, setTopUpError] = useState('');

  // Security & Vault Drawer Modal
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [disablePinInput, setDisablePinInput] = useState('');
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [securityMsg, setSecurityMsg] = useState('');
  const [securityErr, setSecurityErr] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Confirm Write-Off / Delete Modal
  const [confirmAction, setConfirmAction] = useState<{
    type: 'writeoff' | 'delete';
    entry: BookEntry;
  } | null>(null);

  const fmtAmt = (val: number) => (isPrivacyMasked ? maskCurrency() : formatINR(val));
  const fmtName = (name: string) => (isPrivacyMasked ? maskPersonName(name) : name);

  const counts = useMemo(() => {
    let active = 0;
    let overdue = 0;
    let settled = 0;
    for (const e of bookEntries) {
      if (e.status === 'pending' || e.status === 'partial') {
        active++;
        if (e.due_date && e.due_date < today) overdue++;
      } else {
        settled++;
      }
    }
    return { active, overdue, settled };
  }, [bookEntries, today]);

  const filteredEntries = useMemo(() => {
    return bookEntries
      .filter((e) => {
        if (filterTab === 'active' && e.status !== 'pending' && e.status !== 'partial') return false;
        if (filterTab === 'overdue' && !(e.due_date && e.due_date < today && (e.status === 'pending' || e.status === 'partial'))) {
          return false;
        }
        if (filterTab === 'settled' && e.status !== 'settled' && e.status !== 'written_off') return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            e.person_name.toLowerCase().includes(q) ||
            (e.reason || '').toLowerCase().includes(q) ||
            (e.phone || '').includes(q) ||
            String(e.pending_amount).includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [bookEntries, filterTab, searchQuery, today]);

  const handlePinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    const res = await unlockVault(pinInput);
    if (!res.ok) {
      setPinError(res.error || 'Incorrect PIN.');
      setPinInput('');
    } else {
      setPinInput('');
    }
  };

  const openGiveModal = () => {
    setGiveError('');
    setEditingBookEntry(null);
    setPersonName('');
    setPhone('');
    setPaymentLink(bookPaymentProfile.defaultPaymentLink || bookPaymentProfile.upiId || '');
    setReason('');
    setGiveAmount('');
    setSourceMode('Cash in Hand');
    setGivenDate(today);
    setDueDate('');
    setIsGiveModalOpen(true);
  };

  const openEditBookEntryModal = (entry: BookEntry) => {
    setGiveError('');
    setEditingBookEntry(entry);
    setPersonName(entry.person_name);
    setGiveAmount(String(entry.principal_amount));
    const cleanedPhone = entry.phone ? entry.phone.replace(/\D/g, '') : '';
    setPhone(cleanedPhone.length === 12 && cleanedPhone.startsWith('91') ? cleanedPhone.slice(2) : entry.phone || '');
    setPaymentLink(entry.payment_link || '');
    setSourceMode(entry.source_mode);
    setGivenDate(entry.given_date);
    setDueDate(entry.due_date || '');
    setReason(entry.reason || '');
    setIsGiveModalOpen(true);
  };

  const handleSaveBookEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setGiveError('');
    const amt = parseFloat(giveAmount);
    if (!personName.trim()) {
      setGiveError('Enter person name (kisko diya).');
      return;
    }
    const normPhone = normalizeWhatsAppPhone(phone);
    if (!normPhone.valid) {
      setGiveError('Enter a valid 10-digit WhatsApp number so reminders go directly to them.');
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      setGiveError('Enter valid amount greater than ₹0.');
      return;
    }
    if (editingBookEntry && amt < editingBookEntry.recovered_amount - 0.01) {
      setGiveError(
        `Amount cannot be less than already recovered ${formatINR(editingBookEntry.recovered_amount)}.`
      );
      return;
    }
    setIsSaving(true);
    try {
      if (editingBookEntry) {
        await updateBookEntry(editingBookEntry.id, {
          person_name: personName,
          principal_amount: amt,
          phone: normPhone.digits,
          payment_link: paymentLink.trim(),
          source_mode: sourceMode,
          given_date: givenDate,
          due_date: dueDate || undefined,
          reason,
        });
        setSecurityMsg(`Updated details for ${personName.trim()}!`);
        setTimeout(() => setSecurityMsg(''), 3000);
      } else {
        await addBookEntry({
          person_name: personName,
          phone: normPhone.digits,
          payment_link: paymentLink.trim() || undefined,
          reason,
          principal_amount: amt,
          source_mode: sourceMode,
          given_date: givenDate,
          due_date: dueDate || undefined,
        });
      }
      setIsGiveModalOpen(false);
      setEditingBookEntry(null);
      setPersonName('');
      setPhone('');
      setPaymentLink('');
      setReason('');
      setGiveAmount('');
      setDueDate('');
    } catch (err: any) {
      setGiveError(err?.message || 'Could not save entry.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRecordRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoverTarget) return;
    setRecoverError('');
    const amt = parseFloat(recoverAmount);
    if (isNaN(amt) || amt <= 0) {
      setRecoverError('Enter amount received.');
      return;
    }
    try {
      await recordBookRecovery(recoverTarget.id, {
        amount: amt,
        recovered_date: recoverDate,
        mode: recoverMode,
        note: recoverNote,
      });
      setRecoverTarget(null);
      setRecoverAmount('');
      setRecoverNote('');
    } catch (err: any) {
      setRecoverError(err?.message || 'Failed to record recovery.');
    }
  };

  const handleTopUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpTarget) return;
    setTopUpError('');
    const amt = parseFloat(topUpAmount);
    if (isNaN(amt) || amt <= 0) {
      setTopUpError('Enter valid amount greater than ₹0.');
      return;
    }
    try {
      await addBookTopUp(topUpTarget.id, amt, today, topUpNote);
      setTopUpTarget(null);
      setTopUpAmount('');
      setTopUpNote('');
    } catch (err: any) {
      setTopUpError(err?.message || 'Failed to update entry.');
    }
  };

  const openRemindEditor = (entry: BookEntry) => {
    setRemindModalErr('');
    setRemindModalTarget(entry);
    setRemindPhoneInput(entry.phone || '');
    setRemindLinkInput(
      entry.payment_link || bookPaymentProfile.defaultPaymentLink || bookPaymentProfile.upiId || ''
    );
  };

  const handleSendReminder = async (entry: BookEntry, forcePreview: boolean = false) => {
    const normPhone = normalizeWhatsAppPhone(entry.phone);
    const resolvedLink = (
      entry.payment_link ||
      bookPaymentProfile.defaultPaymentLink ||
      bookPaymentProfile.upiId ||
      ''
    ).trim();

    if (forcePreview || !normPhone.valid || !resolvedLink) {
      openRemindEditor(entry);
      return;
    }

    const { message } = buildWhatsAppReminderMessage(entry, bookPaymentProfile);
    try {
      const res = await launchDirectWhatsApp(normPhone.digits, message);
      setSecurityMsg(
        res.launched
          ? `WhatsApp opened for ${entry.person_name} (${res.displayPhone}) with ₹${entry.pending_amount.toLocaleString('en-IN')} + Payment Link.`
          : `WhatsApp message copied for ${entry.person_name}!`
      );
      setTimeout(() => setSecurityMsg(''), 4000);
    } catch (err: any) {
      setRemindModalErr(err?.message || 'Could not open WhatsApp.');
      openRemindEditor(entry);
    }
  };

  const handleConfirmSendRemindModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remindModalTarget) return;
    setRemindModalErr('');

    const normPhone = normalizeWhatsAppPhone(remindPhoneInput);
    if (!normPhone.valid) {
      setRemindModalErr('Enter valid 10-digit WhatsApp number (e.g. 9876543210).');
      return;
    }

    const trimmedLink = remindLinkInput.trim();
    if (!trimmedLink) {
      setRemindModalErr('Enter your Payment Link (https://...) or UPI ID (name@okaxis) to include in WhatsApp msg.');
      return;
    }

    setIsSendingWa(true);
    try {
      await updateBookEntry(remindModalTarget.id, {
        phone: normPhone.digits,
        payment_link: trimmedLink,
      });

      if (!bookPaymentProfile.defaultPaymentLink && !bookPaymentProfile.upiId) {
        if (/^https?:\/\//i.test(trimmedLink)) {
          updateBookPaymentProfile({ defaultPaymentLink: trimmedLink });
        } else if (trimmedLink.includes('@')) {
          updateBookPaymentProfile({ upiId: trimmedLink });
        }
      }

      const updatedEntry: BookEntry = {
        ...remindModalTarget,
        phone: normPhone.digits,
        payment_link: trimmedLink,
      };
      const { message } = buildWhatsAppReminderMessage(updatedEntry, bookPaymentProfile, trimmedLink);
      const res = await launchDirectWhatsApp(normPhone.digits, message);
      setRemindModalTarget(null);
      setSecurityMsg(
        res.launched
          ? `WhatsApp opened for ${updatedEntry.person_name} (${res.displayPhone}) with ₹${updatedEntry.pending_amount.toLocaleString('en-IN')} + Pay Link!`
          : `Message copied! Paste in WhatsApp for ${res.displayPhone}.`
      );
      setTimeout(() => setSecurityMsg(''), 4000);
    } catch (err: any) {
      setRemindModalErr(err?.message || 'Could not launch WhatsApp.');
    } finally {
      setIsSendingWa(false);
    }
  };

  // =========================================================================
  // LOCKED VAULT SCREEN (SHA-256 PIN Gate)
  // =========================================================================
  if (vaultConfig.enabled && !isBookUnlocked) {
    return (
      <div className="max-w-md mx-auto py-8 px-2">
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-card text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Cash & Book Vault Locked</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your 4–6 digit PIN to view who owes you money and manage Cash in Hand.
            </p>
          </div>

          <form onSubmit={handlePinUnlock} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              autoFocus
              className="w-48 mx-auto block text-center text-2xl font-mono font-black tracking-[0.5em] bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 focus:outline-none focus:border-emerald-600"
            />
            {pinError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                {pinError}
              </p>
            )}
            <Button type="submit" variant="primary" size="md" className="w-full" icon={<Unlock className="w-4 h-4" />}>
              Unlock Cash & Book Vault
            </Button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>SHA-256 Salted PIN · Brute-Force Protected</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
      <PageHeader
        title="Cash & Book Khata"
        subtitle="Cash in Hand vs kisse kitne lene hain"
        icon={<BookOpen className="w-4 h-4" />}
        right={
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4 stroke-[3]" />}
            onClick={openGiveModal}
          >
            Give in Book
          </Button>
        }
      />

      {/* Security Control Ribbon */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3 shadow-card flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Seal: {bookIntegrityHash}</span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setProfilePayeeName(bookPaymentProfile.payeeName);
              setProfileUpiId(bookPaymentProfile.upiId);
              setProfileDefaultLink(bookPaymentProfile.defaultPaymentLink);
              setIsPayProfileModalOpen(true);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
              bookPaymentProfile.defaultPaymentLink || bookPaymentProfile.upiId
                ? 'bg-[#EDF2F9] text-[#133B6B] border-[#133B6B]/20'
                : 'bg-[#FFF4EC] text-[#E85D1A] border-[#E85D1A]/30'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>
              {bookPaymentProfile.defaultPaymentLink || bookPaymentProfile.upiId ? 'Pay Link Set ✓' : 'Set Pay Link'}
            </span>
          </button>

          <button
            type="button"
            onClick={togglePrivacyMask}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${isPrivacyMasked
                ? 'bg-[#133B6B] text-white border-[#133B6B]'
                : 'bg-[#F6F7FA] text-[#102A4C] border-slate-200 hover:border-[#133B6B]/40'
              }`}
          >
            {isPrivacyMasked ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{isPrivacyMasked ? 'Unmask' : 'Mask ₹'}</span>
          </button>

          {vaultConfig.enabled && (
            <button
              type="button"
              onClick={lockVault}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSecurityErr('');
              setSecurityMsg('');
              setIsSecurityModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{vaultConfig.enabled ? 'Security' : 'Set PIN'}</span>
          </button>
        </div>
      </div>

      {securityMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {securityMsg}
        </div>
      )}

      {/* Split Summary: Hunter 350 Tank Header + Balanced Cash in Hand & Balance in Book */}
      <HunterHeroCard
        className="border border-slate-200"
        footer={
          <div className="bg-white p-4 space-y-3 text-[#102A4C]">
            {/* Clean flat Liquid vs Book bar */}
            <div className="w-full h-2.5 bg-[#FFF4EC] rounded-full overflow-hidden flex border border-slate-200">
              <div
                className="h-full bg-[#133B6B] transition-all duration-500"
                style={{ width: `${metrics.liquidPercentage}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-[#EDF2F9] border border-[#133B6B]/20">
                <div className="flex items-center gap-1.5 text-[#133B6B] mb-1">
                  <Wallet className="w-4 h-4" />
                  <span className="text-[11px] font-bold uppercase">Cash in Hand</span>
                </div>
                <p className={`text-lg font-black font-mono ${metrics.cashInHand < 0 ? 'text-[#D93829]' : 'text-[#133B6B]'}`}>
                  {fmtAmt(metrics.cashInHand)}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">Ready cash/bank for Hunter</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FFF4EC] border border-[#E85D1A]/25">
                <div className="flex items-center gap-1.5 text-[#E85D1A] mb-1">
                  <BookOpen className="w-4 h-4" />
                  <span className="text-[11px] font-bold uppercase">Balance in Book</span>
                </div>
                <p className="text-lg font-black font-mono text-[#BE4810]">{fmtAmt(metrics.balanceInBook)}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {counts.active} {counts.active === 1 ? 'person' : 'people'} to collect
                </p>
              </div>
            </div>

            {metrics.overdueBookAmount > 0 && (
              <div className="p-3 rounded-2xl bg-[#FFF1EF] border border-[#D93829]/25 text-[#D93829] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{counts.overdue} overdue · {fmtAmt(metrics.overdueBookAmount)} past due date</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterTab('overdue')}
                  className="font-bold underline shrink-0"
                >
                  View
                </button>
              </div>
            )}
          </div>
        }
      >
        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-white/75 uppercase tracking-wider">Total Net Fund (Book Value)</p>
            <p className="text-2xl font-black font-mono text-[#FFC700] mt-0.5">{fmtAmt(metrics.currentBalance)}</p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/20">
            {metrics.liquidPercentage}% Liquid
          </span>
        </div>
      </HunterHeroCard>

      {/* Filter & Search */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search person name, phone, reason, amount..."
            className="w-full bg-white border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 shadow-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'active', label: `To Collect (${counts.active})` },
            { id: 'overdue', label: `Overdue (${counts.overdue})` },
            { id: 'settled', label: `Settled (${counts.settled})` },
            { id: 'all', label: `All (${bookEntries.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${filterTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Person Ledger Feed */}
      <div className="space-y-3">
        {filteredEntries.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center shadow-card space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">No entries in this view</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Jab bhi savings me se kisi ko wapas aane wala paisa dein, &ldquo;Give in Book&rdquo; me record karein.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={openGiveModal}
            >
              Add Receivable Entry
            </Button>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const isActive = entry.status === 'pending' || entry.status === 'partial';
            const isOverdue = isActive && Boolean(entry.due_date && entry.due_date < today);
            const recPct =
              entry.principal_amount > 0
                ? Math.min(100, Math.round((entry.recovered_amount / entry.principal_amount) * 100))
                : 0;
            const isExpanded = expandedId === entry.id;

            return (
              <div
                key={entry.id}
                className={`bg-white border rounded-3xl p-4 shadow-card space-y-3 ${isOverdue ? 'border-rose-300' : 'border-slate-200/80'
                  }`}
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ${entry.status === 'settled'
                          ? 'bg-emerald-100 text-emerald-800'
                          : isOverdue
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                    >
                      {entry.person_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-bold text-slate-900 truncate">{fmtName(entry.person_name)}</p>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${entry.status === 'settled'
                              ? 'bg-emerald-100 text-emerald-800'
                              : entry.status === 'written_off'
                                ? 'bg-slate-200 text-slate-700'
                                : isOverdue
                                  ? 'bg-rose-100 text-rose-700'
                                  : entry.status === 'partial'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-amber-100 text-amber-800'
                            }`}
                        >
                          {isOverdue ? 'Overdue' : entry.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {formatDate(entry.given_date, 'short')}
                        </span>
                        {entry.due_date && (
                          <span className={isOverdue ? 'text-rose-600 font-bold' : ''}>
                            • Due: {formatDate(entry.due_date, 'short')}
                          </span>
                        )}
                        {entry.phone && !isPrivacyMasked && (
                          <span className="inline-flex items-center gap-1 text-[#133B6B] font-semibold">
                            • <Phone className="w-2.5 h-2.5" /> {normalizeWhatsAppPhone(entry.phone).display}
                          </span>
                        )}
                        {(entry.payment_link || bookPaymentProfile.defaultPaymentLink || bookPaymentProfile.upiId) && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#133B6B] bg-[#EDF2F9] px-1.5 py-0.5 rounded">
                            <Link2 className="w-2.5 h-2.5" /> Pay Link
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">Due Now</p>
                    <p
                      className={`text-base font-black font-mono ${entry.pending_amount > 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                    >
                      {fmtAmt(entry.pending_amount)}
                    </p>
                  </div>
                </div>

                {entry.reason && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-1.5 border border-slate-100">
                    {entry.reason}
                  </p>
                )}

                {/* Given vs Recovered Progress */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Given: <strong className="font-mono text-slate-800">{fmtAmt(entry.principal_amount)}</strong>
                    </span>
                    <span>
                      Recovered:{' '}
                      <strong className="font-mono text-emerald-700">{fmtAmt(entry.recovered_amount)}</strong> ({recPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${entry.status === 'settled' ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                      style={{ width: `${recPct}%` }}
                    />
                  </div>
                </div>

                {/* Actions Row */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {isActive && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRecoverError('');
                          setRecoverTarget(entry);
                          setRecoverAmount(String(entry.pending_amount));
                          setRecoverDate(today);
                          setRecoverMode('Cash in Hand');
                          setRecoverNote('');
                        }}
                        className="flex-1 min-w-[95px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 active:scale-95 transition-all"
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        Collect ₹
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTopUpError('');
                          setTopUpTarget(entry);
                          setTopUpAmount('');
                          setTopUpNote('');
                        }}
                        className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        +More
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSendReminder(entry, false)}
                        className="py-2 px-2.5 rounded-xl bg-[#FFF8DB] hover:bg-[#FFE999] text-[#133B6B] border border-[#FFC700] text-xs font-bold flex items-center gap-1 active:scale-95 transition-all"
                        title="Open direct WhatsApp chat with due amount + payment link"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => openEditBookEntryModal(entry)}
                    className="py-2 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:text-[#133B6B] hover:border-[#133B6B]/40 text-xs font-semibold flex items-center gap-1"
                    title="Edit person data (name, amount, WhatsApp, dates, note)"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                    className="py-2 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold flex items-center gap-1 ml-auto"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>{entry.repayments.length}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Expanded Repayment Audit Trail & Danger Actions */}
                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Recovery Audit Trail ({entry.repayments.length})
                    </p>
                    {entry.repayments.length === 0 ? (
                      <p className="text-xs text-slate-400">No repayments recorded yet.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {entry.repayments.map((rep) => (
                          <div
                            key={rep.id}
                            className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2 border border-slate-100"
                          >
                            <div>
                              <span className="font-bold text-slate-800">{formatDate(rep.recovered_date, 'short')}</span>
                              <span className="text-slate-500"> · {rep.mode}</span>
                              {rep.note && <p className="text-[10px] text-slate-500">{rep.note}</p>}
                            </div>
                            <span className="font-mono font-bold text-emerald-700">+{fmtAmt(rep.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2 flex-wrap">
                      {isActive && (
                        <>
                          <button
                            type="button"
                            onClick={() => openRemindEditor(entry)}
                            className="text-[11px] font-semibold text-[#133B6B] hover:underline"
                          >
                            Preview WhatsApp Msg
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'writeoff', entry })}
                            className="text-[11px] font-semibold text-amber-700 hover:underline"
                          >
                            Mark Unrecoverable (Write-Off)
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'delete', entry })}
                        className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 hover:underline ml-auto"
                      >
                        <Trash2 className="w-3 h-3" /> Delete Entry
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal 1: Add or Edit Person & Book Entry */}
      <Modal
        isOpen={isGiveModalOpen}
        onClose={() => {
          setIsGiveModalOpen(false);
          setEditingBookEntry(null);
        }}
        title={
          editingBookEntry
            ? `Edit Person Data — ${editingBookEntry.person_name}`
            : 'Give Money in Book (Udhar / Advance)'
        }
        subtitle={
          editingBookEntry
            ? `Already Recovered: ${formatINR(editingBookEntry.recovered_amount)} · Edit name, amount, WhatsApp no. & link`
            : 'Paisa jo bahar gaya par wapas aana hai — Cash in Hand se adjust hoga'
        }
      >
        <form onSubmit={handleSaveBookEntry} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Person Name (Kisko Diya) *</label>
            <input
              type="text"
              required
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Amount (₹) *</label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={giveAmount}
                onChange={(e) => setGiveAmount(e.target.value)}
                placeholder="5000"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-sm font-mono font-bold focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                WhatsApp Number * <span className="font-normal text-slate-400">(for direct reminder)</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#133B6B]">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98765 43210"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-2.5 text-sm font-mono font-bold focus:outline-none focus:border-[#133B6B]"
                />
              </div>
              {phone && (
                <p className={`text-[10px] mt-1 font-semibold ${normalizeWhatsAppPhone(phone).valid ? 'text-[#133B6B]' : 'text-[#D93829]'}`}>
                  {normalizeWhatsAppPhone(phone).valid
                    ? `WhatsApp Direct Target: ${normalizeWhatsAppPhone(phone).display}`
                    : 'Enter at least 10 digits (WhatsApp number)'}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Payment Link or UPI ID (Sent in Remind Msg)
            </label>
            <input
              type="text"
              value={paymentLink}
              onChange={(e) => setPaymentLink(e.target.value)}
              placeholder="e.g. https://razorpay.me/@leena ya 9876543210@ybl"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none focus:border-[#133B6B]"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              UPI ID dalne par exact ₹ amount ka UPI link automatically msg me ban jayega.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Paid From</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Cash in Hand', 'Bank / UPI'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSourceMode(m)}
                  className={`py-2 rounded-xl text-xs font-bold border ${sourceMode === m
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Given Date *</label>
              <input
                type="date"
                required
                value={givenDate}
                onChange={(e) => setGivenDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Return Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Reason / Note</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Temporary medical / shop advance"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs"
            />
          </div>

          {editingBookEntry && Number(giveAmount) >= editingBookEntry.recovered_amount && (
            <div className="p-2.5 rounded-xl bg-[#EDF2F9] border border-[#133B6B]/20 text-[11px] text-[#133B6B] font-semibold flex items-center justify-between">
              <span>Recovered: {formatINR(editingBookEntry.recovered_amount)}</span>
              <span>
                Updated Due: {formatINR(Math.max(0, (parseFloat(giveAmount) || 0) - editingBookEntry.recovered_amount))}
              </span>
            </div>
          )}

          {Number(giveAmount) > metrics.cashInHand && !editingBookEntry && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-medium">
              Note: This amount exceeds your current Cash in Hand ({formatINR(metrics.cashInHand)}).
            </div>
          )}

          {giveError && <p className="text-xs text-rose-600 font-semibold">{giveError}</p>}

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsGiveModalOpen(false);
                setEditingBookEntry(null);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving} className="flex-1">
              {editingBookEntry ? 'Update Person Data' : 'Save Book Entry'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Collect Recovery */}
      <Modal
        isOpen={Boolean(recoverTarget)}
        onClose={() => setRecoverTarget(null)}
        title={recoverTarget ? `Collect from ${recoverTarget.person_name}` : 'Collect Recovery'}
        subtitle={recoverTarget ? `Pending Due: ${formatINR(recoverTarget.pending_amount)} → moves back into Cash in Hand` : ''}
      >
        {recoverTarget && (
          <form onSubmit={handleRecordRecovery} className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Recovered Amount (₹) *</label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRecoverAmount(String(Math.round(recoverTarget.pending_amount / 2)))}
                    className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecoverAmount(String(recoverTarget.pending_amount))}
                    className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded"
                  >
                    Full ({formatINR(recoverTarget.pending_amount)})
                  </button>
                </div>
              </div>
              <input
                type="number"
                step="any"
                min="1"
                max={recoverTarget.pending_amount}
                required
                value={recoverAmount}
                onChange={(e) => setRecoverAmount(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-lg font-mono font-black focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['Cash in Hand', 'Bank / UPI'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setRecoverMode(m)}
                  className={`py-2 rounded-xl text-xs font-bold border ${recoverMode === m
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Date</label>
              <input
                type="date"
                required
                value={recoverDate}
                onChange={(e) => setRecoverDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Note</label>
              <input
                type="text"
                value={recoverNote}
                onChange={(e) => setRecoverNote(e.target.value)}
                placeholder="e.g. Received via GPay"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs"
              />
            </div>

            {recoverError && <p className="text-xs text-rose-600 font-semibold">{recoverError}</p>}

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setRecoverTarget(null)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="flex-1" icon={<CheckCircle2 className="w-4 h-4" />}>
                Confirm Received
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal 3: Top-Up Existing Person */}
      <Modal
        isOpen={Boolean(topUpTarget)}
        onClose={() => setTopUpTarget(null)}
        title={topUpTarget ? `Add More to ${topUpTarget.person_name}` : 'Add More'}
        subtitle={topUpTarget ? `Current Pending: ${formatINR(topUpTarget.pending_amount)}` : ''}
      >
        <form onSubmit={handleTopUpSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Additional Amount (₹) *</label>
            <input
              type="number"
              step="any"
              min="1"
              required
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-lg font-mono font-black"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Note</label>
            <input
              type="text"
              value={topUpNote}
              onChange={(e) => setTopUpNote(e.target.value)}
              placeholder="e.g. Extra petrol/emergency help"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs"
            />
          </div>
          {topUpError && <p className="text-xs text-rose-600 font-semibold">{topUpError}</p>}
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setTopUpTarget(null)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              Add to Book
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 4: Confirm Write-Off or Delete */}
      <Modal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.type === 'writeoff' ? 'Write-Off Unrecovered Amount?' : 'Delete Book Entry?'}
        subtitle={
          confirmAction?.type === 'writeoff'
            ? `Unrecovered ${formatINR(confirmAction.entry.pending_amount)} will be converted to an expense withdrawal so your Savings Goal stays accurate.`
            : 'This will permanently remove this record from your Cash & Book ledger.'
        }
      >
        {confirmAction && (
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setConfirmAction(null)} className="flex-1">
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              className="flex-1"
              onClick={async () => {
                if (confirmAction.type === 'writeoff') {
                  await writeOffBookEntry(confirmAction.entry.id);
                } else {
                  await deleteBookEntry(confirmAction.entry.id);
                }
                setConfirmAction(null);
              }}
            >
              {confirmAction.type === 'writeoff' ? 'Confirm Write-Off' : 'Confirm Delete'}
            </Button>
          </div>
        )}
      </Modal>

      {/* Modal 5: Vault Security, AES-256 Backup & Audit Log */}
      <Modal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        title="Vault Security & Encrypted Backup"
        subtitle="Protect Cash & Book ledger with SHA-256 PIN & AES-256-GCM Backup"
      >
        <div className="space-y-4">
          {securityErr && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {securityErr}
            </div>
          )}

          {/* Setup / Disable PIN */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">
                {vaultConfig.enabled ? 'PIN Lock Enabled ✓' : 'Enable 4–6 Digit Vault PIN'}
              </span>
              <span className="text-[10px] font-mono text-slate-500">Salted SHA-256</span>
            </div>

            {!vaultConfig.enabled ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New PIN (4-6)"
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Confirm PIN"
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    setSecurityErr('');
                    if (newPin !== confirmPin) {
                      setSecurityErr('PINs do not match.');
                      return;
                    }
                    try {
                      await setupVaultPin(newPin, false);
                      setNewPin('');
                      setConfirmPin('');
                      setSecurityMsg('Vault PIN Lock enabled securely!');
                      setIsSecurityModalOpen(false);
                    } catch (err: any) {
                      setSecurityErr(err?.message || 'Failed to set PIN.');
                    }
                  }}
                >
                  Activate Vault Lock
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={disablePinInput}
                  onChange={(e) => setDisablePinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter current PIN to disable"
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                />
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={async () => {
                    setSecurityErr('');
                    const res = await disableVaultPin(disablePinInput);
                    if (!res.ok) {
                      setSecurityErr(res.error || 'Wrong PIN');
                      return;
                    }
                    setDisablePinInput('');
                    setSecurityMsg('Vault PIN lock disabled.');
                    setIsSecurityModalOpen(false);
                  }}
                >
                  Disable PIN
                </Button>
              </div>
            )}
          </div>

          {/* AES-256 Encrypted Backup Export / Import */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div>
              <p className="text-xs font-bold text-slate-900">AES-256 Encrypted Vault Backup</p>
              <p className="text-[11px] text-slate-500">
                Export or restore encrypted `.huntervault.json` protected by a password/PIN
              </p>
            </div>
            <input
              type="password"
              value={backupPassphrase}
              onChange={(e) => setBackupPassphrase(e.target.value)}
              placeholder="Encryption Password / PIN (min 4 chars)"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                onClick={async () => {
                  setSecurityErr('');
                  try {
                    await exportEncryptedBackup(backupPassphrase);
                    setSecurityMsg('AES-256 encrypted backup exported!');
                  } catch (err: any) {
                    setSecurityErr(err?.message || 'Export failed.');
                  }
                }}
              >
                Export Vault
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<Upload className="w-3.5 h-3.5" />}
                onClick={() => {
                  setSecurityErr('');
                  fileInputRef.current?.click();
                }}
              >
                Restore Vault
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.huntervault"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const text = await file.text();
                    await importEncryptedBackup(text, backupPassphrase);
                    setSecurityMsg('Encrypted vault restored & verified!');
                    setIsSecurityModalOpen(false);
                  } catch (err: any) {
                    setSecurityErr(err?.message || 'Decrypt/restore failed.');
                  } finally {
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </div>

          {/* Audit Activity Log */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Security & Book Audit Log ({auditLogs.length})
            </p>
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-400">No security or book activity logged yet.</p>
              ) : (
                auditLogs.slice(0, 15).map((ev) => (
                  <div key={ev.id} className="text-[11px] bg-slate-50 border border-slate-100 rounded-xl p-2">
                    <div className="flex justify-between font-bold text-slate-700">
                      <span>{ev.action}</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {new Date(ev.timestamp).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{ev.details}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Modal>

      {/* Modal 6: Direct WhatsApp Reminder + Payment Link Editor */}
      <Modal
        isOpen={Boolean(remindModalTarget)}
        onClose={() => setRemindModalTarget(null)}
        title={remindModalTarget ? `WhatsApp Reminder — ${remindModalTarget.person_name}` : 'WhatsApp Reminder'}
        subtitle={
          remindModalTarget
            ? `Direct WhatsApp msg jayega: Pending ${formatINR(remindModalTarget.pending_amount)} + Payment Link`
            : ''
        }
      >
        {remindModalTarget && (
          <form onSubmit={handleConfirmSendRemindModal} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                WhatsApp Number *
              </label>
              <input
                type="tel"
                inputMode="tel"
                required
                value={remindPhoneInput}
                onChange={(e) => setRemindPhoneInput(e.target.value)}
                placeholder="e.g. 9876543210 or +919876543210"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-mono font-bold focus:outline-none focus:border-[#133B6B]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Payment Link / UPI ID *
              </label>
              <input
                type="text"
                required
                value={remindLinkInput}
                onChange={(e) => setRemindLinkInput(e.target.value)}
                placeholder="https://... payment link OR yourname@ybl UPI ID"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none focus:border-[#133B6B]"
              />
            </div>

            {/* Live WhatsApp Message Preview */}
            <div className="p-3 rounded-2xl bg-[#EDF2F9] border border-[#133B6B]/20 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#133B6B]">
                Live WhatsApp Message Preview
              </p>
              <pre className="text-[11px] text-[#102A4C] whitespace-pre-wrap font-sans leading-relaxed">
                {
                  buildWhatsAppReminderMessage(
                    remindModalTarget,
                    bookPaymentProfile,
                    remindLinkInput
                  ).message
                }
              </pre>
            </div>

            {remindModalErr && <p className="text-xs text-[#D93829] font-semibold">{remindModalErr}</p>}

            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  const norm = normalizeWhatsAppPhone(remindPhoneInput);
                  await updateBookEntry(remindModalTarget.id, {
                    phone: norm.valid ? norm.digits : remindPhoneInput.trim(),
                    payment_link: remindLinkInput.trim() || undefined,
                  });
                  setRemindModalTarget(null);
                  setSecurityMsg('Contact & link saved!');
                  setTimeout(() => setSecurityMsg(''), 2500);
                }}
                className="flex-1"
              >
                Save Only
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={isSendingWa}
                icon={<Send className="w-3.5 h-3.5" />}
                className="flex-1"
              >
                Send on WhatsApp
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal 7: Default Payment Link / UPI Profile Setup */}
      <Modal
        isOpen={isPayProfileModalOpen}
        onClose={() => setIsPayProfileModalOpen(false)}
        title="Default Payment Link & UPI Setup"
        subtitle="Har WhatsApp reminder me automatic amount ke saath link attach hoga"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateBookPaymentProfile({
              payeeName: profilePayeeName,
              upiId: profileUpiId,
              defaultPaymentLink: profileDefaultLink,
            });
            setIsPayProfileModalOpen(false);
            setSecurityMsg('Default Payment Link & UPI profile saved!');
            setTimeout(() => setSecurityMsg(''), 3000);
          }}
          className="space-y-3.5"
        >
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Your Display Name
            </label>
            <input
              type="text"
              value={profilePayeeName}
              onChange={(e) => setProfilePayeeName(e.target.value)}
              placeholder="Leena Mundhada"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-[#133B6B]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              UPI ID (Auto builds ₹ amount pay link)
            </label>
            <input
              type="text"
              value={profileUpiId}
              onChange={(e) => setProfileUpiId(e.target.value)}
              placeholder="e.g. 9876543210@ybl or leena@okicici"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-[#133B6B]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Custom Payment Link URL (Optional HTTPS)
            </label>
            <input
              type="text"
              value={profileDefaultLink}
              onChange={(e) => setProfileDefaultLink(e.target.value)}
              placeholder="https://razorpay.me/@yourname (or PhonePe/Paytm link)"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-medium focus:outline-none focus:border-[#133B6B]"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setIsPayProfileModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              Save Link Setup
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

