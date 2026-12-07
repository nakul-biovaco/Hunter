import React from 'react';
import { Settings } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';

export const Navbar: React.FC = () => {
  const { isSupabaseOnline, setActivePage } = useHunter();

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-5 py-3 pt-safe shadow-sm">
      <div className="flex items-center justify-between max-w-lg mx-auto">
        {/* Royal Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#0047AB] border-2 border-[#FFC700] flex items-center justify-center shadow-sm">
            <span className="text-[11px] font-black text-[#FFC700] tracking-tight">HF</span>
          </div>
          <div>
            <h1 className="text-[15px] font-bold text-[#0F2557] tracking-tight leading-none flex items-center gap-1.5">
              <span>Hunter Fund</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#FFC700]" />
            </h1>
            <p className="text-[10px] text-[#0047AB] font-semibold mt-0.5 leading-none">
              RE Hunter 350 • Mumbai Yellow
            </p>
          </div>
        </div>

        {/* Right: Sync + Settings */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#F9F8F4] border border-slate-200">
            <span className={`w-2 h-2 rounded-full ${isSupabaseOnline ? 'bg-[#0047AB]' : 'bg-[#FF5E1A]'}`} />
            <span className="text-[10px] font-semibold text-[#0F2557]">
              {isSupabaseOnline ? 'Synced' : 'Local'}
            </span>
          </div>

          <button
            onClick={() => setActivePage('settings')}
            className="w-8 h-8 rounded-full bg-[#EEF4FF] border border-[#0047AB]/20 flex items-center justify-center text-[#0047AB] hover:bg-[#0047AB] hover:text-white active:scale-90 transition-colors tap-highlight"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
