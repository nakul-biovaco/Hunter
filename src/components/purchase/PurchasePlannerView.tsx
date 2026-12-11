import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Building2,
  ShoppingBag,
} from 'lucide-react';
import { useHunter } from '../../context/HunterContext';
import { formatINR, formatPercent, formatDate } from '../../lib/formatters';
import { Button } from '../common/Button';
import { PageHeader } from '../common/PageHeader';
import { HunterHeroCard } from '../common/HunterHeroCard';

export const PurchasePlannerView: React.FC = () => {
  const { goal, metrics, accessories, toggleAccessory, setActivePage } = useHunter();

  const [exShowroom, setExShowroom] = useState<number>(169656);
  const [rto, setRto] = useState<number>(21500);
  const [insurance, setInsurance] = useState<number>(11450);
  const [warranty, setWarranty] = useState<number>(3200);
  const [rsa, setRsa] = useState<number>(1499);
  const [otherCharges, setOtherCharges] = useState<number>(1800);

  const selectedAccessories = useMemo(() => {
    return accessories.filter((a) => a.selected);
  }, [accessories]);

  const accessoriesTotal = useMemo(() => {
    return selectedAccessories.reduce((sum, a) => sum + a.price, 0);
  }, [selectedAccessories]);

  const totalOnRoadPrice = useMemo(() => {
    return (
      (Number(exShowroom) || 0) +
      (Number(rto) || 0) +
      (Number(insurance) || 0) +
      (Number(warranty) || 0) +
      (Number(rsa) || 0) +
      (Number(otherCharges) || 0) +
      accessoriesTotal
    );
  }, [exShowroom, rto, insurance, warranty, rsa, otherCharges, accessoriesTotal]);

  const fundingGap = Math.max(0, totalOnRoadPrice - metrics.currentBalance);
  const downPaymentProgress =
    goal.target_amount > 0 ? Math.min(100, Math.max(0, (metrics.currentBalance / goal.target_amount) * 100)) : 0;

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto">
      <PageHeader
        title="Purchase Planner"
        subtitle="Hunter 350 on-road price & accessories"
        icon={<ShoppingBag className="w-4 h-4" />}
        right={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setActivePage('dealer-comparison')}
            icon={<Building2 className="w-3.5 h-3.5" />}
          >
            Dealers
          </Button>
        }
      />

      {/* Unified Hunter 350 Tank On-Road Hero Card */}
      <HunterHeroCard
        footer={
          <div className="grid grid-cols-2 divide-x divide-white/15">
            <div className="px-4 py-3 text-center">
              <p className="text-[10px] text-white/70 uppercase tracking-wide mb-0.5">Hunter Fund Balance</p>
              <p className="text-sm font-bold font-mono text-white">{formatINR(metrics.currentBalance)}</p>
            </div>
            <div className="px-4 py-3 text-center">
              <p className="text-[10px] text-[#FFC700] uppercase tracking-wide mb-0.5">Remaining Gap</p>
              <p className="text-sm font-bold font-mono text-[#FFC700]">{formatINR(fundingGap)}</p>
            </div>
          </div>
        }
      >
        <div className="px-5 pt-5 pb-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold text-white/75 uppercase tracking-wider">Estimated On-Road Price</p>
              <div className="text-3xl font-black font-mono text-[#FFC700] mt-0.5">
                {formatINR(totalOnRoadPrice)}
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/20">
              {selectedAccessories.length} Accessories
            </span>
          </div>
          <p className="text-xs text-white/75 mt-1">
            Target {formatDate(goal.target_date, 'medium')} · {metrics.daysRemaining}d left · Ex-Showroom, RTO & gear
          </p>

          <div className="mt-4">
            <div className="flex justify-between text-[11px] mb-1.5">
              <span className="text-white/75 font-semibold">Down Payment Progress</span>
              <span className="font-mono font-black text-[#FFC700]">{formatPercent(downPaymentProgress)}</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-[#FFC700] h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${downPaymentProgress}%` }}
              />
            </div>
          </div>
        </div>
      </HunterHeroCard>

      {/* Editable Cost Parameters */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 space-y-3 shadow-card">
        <h3 className="text-sm font-bold text-slate-900">Price Components</h3>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Ex-Showroom Price (₹)
          </label>
          <input
            type="number"
            value={exShowroom}
            onChange={(e) => setExShowroom(Number(e.target.value) || 0)}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all shadow-sm"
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
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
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
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
              Warranty
            </label>
            <input
              type="number"
              value={warranty}
              onChange={(e) => setWarranty(Number(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
              RSA
            </label>
            <input
              type="number"
              value={rsa}
              onChange={(e) => setRsa(Number(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
              Other
            </label>
            <input
              type="number"
              value={otherCharges}
              onChange={(e) => setOtherCharges(Number(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Official Accessories Checklist */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 space-y-3 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Genuine Accessories</h3>
          <span className="text-xs font-mono font-bold text-emerald-700">{formatINR(accessoriesTotal)}</span>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {accessories.map((acc) => (
            <div
              key={acc.id}
              onClick={() => toggleAccessory(acc.id)}
              className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between tap-highlight ${acc.selected
                  ? 'bg-emerald-50/60 border-emerald-300'
                  : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
                }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${acc.selected
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300'
                    }`}
                >
                  {acc.selected && <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">{acc.name}</p>
                  <span className="text-[10px] text-slate-500">{acc.isMandatory ? 'Recommended Protection' : 'Optional'}</span>
                </div>
              </div>
              <span className="font-mono font-bold text-xs text-emerald-700">
                {formatINR(acc.price)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
