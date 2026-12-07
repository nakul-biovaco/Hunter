import React from 'react';
import { Settings } from 'lucide-react';
import { useHunter } from '../../context/HunterContext';

export const Navbar: React.FC = () => {
  const { isSupabaseOnline, setActivePage } = useHunter();

  return (
    <header className="sticky top-0 z-40 bg-[#121212]/98 backdrop-blur-lg border-b-2 border-[#FFC700] px-5 py-3 pt-safe shadow-md">
      <div className="flex items-center justify-between max-w-lg mx-auto">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FFC700] flex items-center justify-center shadow-sm ring-1 ring-[#FF5E1A]/40">
            <span className="text-[11px] font-black text-[#121212] tracking-tight">HF</span>
          </div>
          <div>
            <h1 className="text-[15px] font-bold text-white tracking-tight leading-none flex items-center gap-1.5">
              <span>Hunter Fund</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#FFC700]" />
            </h1>
            <p className="text-[10px] text-[#FFC700]/90 font-medium mt-0.5 leading-none">
              RE Hunter 350 • Mumbai Yellow
            </p>
          </div>
        </div>

        {/* Right: Sync + Settings */}
        <div className="flex items-center gap-2">
          {/* Sync status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/10 border border-white/15">
            <span className={`w-1.5 h-1.5 rounded-full ${isSupabaseOnline ? 'bg-[#FFC700]' : 'bg-[#FF5E1A]'}`} />
            <span className="text-[10px] font-semibold text-white/90">
              {isSupabaseOnline ? 'Synced' : 'Local'}
            </span>
          </div>

          <button
            onClick={() => setActivePage('settings')}
            className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[#FFC700] hover:bg-white/20 active:scale-90 transition-transform tap-highlight"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
