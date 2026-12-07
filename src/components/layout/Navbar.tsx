import React from 'react';
import { Settings } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';

export const Navbar: React.FC = () => {
  const { isSupabaseOnline, setActivePage } = useHunter();

  return (
    <header className="sticky top-0 z-40 bg-[#0047AB] border-b-[3px] border-[#FFC700] px-5 py-3 pt-safe shadow-md">
      <div className="flex items-center justify-between max-w-lg mx-auto">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FFC700] flex items-center justify-center shadow-sm ring-2 ring-[#FF5E1A]">
            <span className="text-[11px] font-black text-[#0047AB] tracking-tight">HF</span>
          </div>
          <div>
            <h1 className="text-[15px] font-extrabold text-white tracking-tight leading-none flex items-center gap-1.5">
              <span>Hunter Fund</span>
              <span className="w-2 h-2 rounded-full bg-[#FF5E1A] ring-2 ring-[#FFC700]" />
            </h1>
            <p className="text-[10px] text-[#FFC700] font-bold mt-0.5 leading-none">
              RE Hunter 350 • Mumbai Yellow
            </p>
          </div>
        </div>

        {/* Right: Sync + Settings */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/15 border border-[#FFC700]/40">
            <span className={`w-2 h-2 rounded-full ${isSupabaseOnline ? 'bg-[#FFC700]' : 'bg-[#FF5E1A]'}`} />
            <span className="text-[10px] font-bold text-white">
              {isSupabaseOnline ? 'Synced' : 'Local'}
            </span>
          </div>

          <button
            onClick={() => setActivePage('settings')}
            className="w-8 h-8 rounded-full bg-[#FFC700] border border-white/40 flex items-center justify-center text-[#0047AB] hover:bg-[#FFD43B] active:scale-90 transition-transform tap-highlight shadow-sm"
            title="Settings"
          >
            <Settings className="w-4 h-4 stroke-[2.4]" />
          </button>
        </div>
      </div>
    </header>
  );
};
