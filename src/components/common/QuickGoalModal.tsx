import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, Save } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { useHunter } from '../../context/HunterContext';
import { calculateMetrics } from '../../lib/calculations';
import { addDaysToDateString, formatDate, formatINR, getTodayString } from '../../lib/formatters';

interface QuickGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickGoalModal: React.FC<QuickGoalModalProps> = ({ isOpen, onClose }) => {
  const { goal, updateGoal, transactions, bookEntries } = useHunter();

  const [targetDate, setTargetDate] = useState(goal.target_date);
  const [targetAmount, setTargetAmount] = useState(String(goal.target_amount));
  const [openingBalance, setOpeningBalance] = useState(String(goal.opening_balance));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTargetDate(goal.target_date);
      setTargetAmount(String(goal.target_amount));
      setOpeningBalance(String(goal.opening_balance));
    }
  }, [isOpen, goal]);

  const todayStr = getTodayString();

  const previewMetrics = useMemo(() => {
    return calculateMetrics(
      {
        ...goal,
        target_date: targetDate || goal.target_date,
        target_amount: Math.max(0, parseFloat(targetAmount) || 0),
        opening_balance: Math.max(0, parseFloat(openingBalance) || 0),
      },
      transactions,
      todayStr,
      bookEntries
    );
  }, [goal, targetDate, targetAmount, openingBalance, transactions, todayStr, bookEntries]);

  const presets = [
    { label: '+15d', days: 15 },
    { label: '+30d', days: 30 },
    { label: '+60d', days: 60 },
    { label: '+90d', days: 90 },
  ];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetDate) return;
    setSaving(true);
    try {
      await updateGoal({
        target_date: targetDate,
        target_amount: Math.max(1000, parseFloat(targetAmount) || goal.target_amount),
        opening_balance: Math.max(0, parseFloat(openingBalance) || 0),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Dynamic Goal & Target Date"
      subtitle="Change target date or amount — all calculations update live"
    >
      <form onSubmit={handleSave} className="space-y-4">
        {/* Target Date */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#133B6B]" />
              Target Date *
            </label>
            <span className="text-[11px] font-bold text-[#133B6B]">
              {formatDate(targetDate, 'medium')}
            </span>
          </div>
          <input
            type="date"
            required
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full bg-[#F6F7FA] border border-[#DCE3ED] rounded-2xl px-4 py-3 text-sm font-bold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
          />
          <div className="grid grid-cols-4 gap-1.5 mt-2">
            {presets.map((p) => {
              const pDate = addDaysToDateString(todayStr, p.days);
              const active = targetDate === pDate;
              return (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => setTargetDate(pDate)}
                  className={`py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                    active
                      ? 'bg-[#133B6B] text-[#FFC700] border-[#133B6B]'
                      : 'bg-white text-[#102A4C] border-[#DCE3ED] hover:border-[#133B6B]/40'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Amount + Opening Balance */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Target Amount (₹)
            </label>
            <input
              type="number"
              required
              min={1000}
              step="any"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full bg-[#F6F7FA] border border-[#DCE3ED] rounded-2xl px-3.5 py-2.5 text-sm font-mono font-bold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Opening Bal (₹)
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="w-full bg-[#F6F7FA] border border-[#DCE3ED] rounded-2xl px-3.5 py-2.5 text-sm font-mono font-bold text-[#102A4C] focus:outline-none focus:bg-white focus:border-[#133B6B]"
            />
          </div>
        </div>

        {/* Live Calculation Impact Preview */}
        <div className="rounded-2xl bg-[#133B6B] text-white p-4 border-t-4 border-[#FFC700] space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-white/75">Live Calculation Preview</span>
            <span className="font-mono font-bold text-[#FFC700]">
              {previewMetrics.daysRemaining} days left
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-center">
            <div>
              <p className="text-[10px] text-white/70 uppercase">Remaining</p>
              <p className="text-xs font-black font-mono text-white mt-0.5">
                {formatINR(previewMetrics.remainingAmount)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#FFC700] uppercase">Daily Goal</p>
              <p className="text-xs font-black font-mono text-[#FFC700] mt-0.5">
                {formatINR(previewMetrics.dailyRequiredSavings)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-white/70 uppercase">Weekly</p>
              <p className="text-xs font-black font-mono text-white mt-0.5">
                {formatINR(previewMetrics.weeklyRequiredSavings)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={saving} icon={<Save className="w-4 h-4" />} className="flex-1">
            Apply Live
          </Button>
        </div>
      </form>
    </Modal>
  );
};
