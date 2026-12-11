import React from 'react';

interface HunterHeroCardProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

/**
 * Unified Hunter 350 Tank-inspired Hero Container:
 * - Upper Tank Crown: #FFC700 (Marigold Yellow) with crisp flat diagonal white racing ticks
 * - Tank Body: #133B6B (Deep Hunter Tank Petrol Navy)
 * - Tank Lower Trim: 3px #D93829 (Royal Enfield Racing Vermilion Stripe)
 * - Belly Bar: #0E2D54 (Deep Tank Belly Navy)
 */
export const HunterHeroCard: React.FC<HunterHeroCardProps> = ({
  children,
  footer,
  className = '',
}) => {
  return (
    <div
      className={`bg-[#133B6B] text-white rounded-3xl overflow-hidden shadow-card ${className}`}
    >
      {/* Top Tank Crown: Mumbai Yellow + Diagonal White Tank Racing Ticks */}
      <div className="relative h-2 bg-[#FFC700] w-full overflow-hidden">
        <svg
          className="absolute right-0 top-0 h-full w-24 pointer-events-none"
          viewBox="0 0 96 8"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="8,8 14,0 20,0 14,8" fill="#FFFFFF" />
          <polygon points="22,8 28,0 34,0 28,8" fill="#FFFFFF" />
          <polygon points="36,8 42,0 48,0 42,8" fill="#FFFFFF" />
          <polygon points="50,8 56,0 62,0 56,8" fill="#FFFFFF" />
          <polygon points="64,8 70,0 76,0 70,8" fill="#FFFFFF" />
          <polygon points="78,8 84,0 90,0 84,8" fill="#FFFFFF" />
        </svg>
      </div>

      {/* Main Tank Navy Body */}
      {children}

      {/* Lower Royal Enfield Vermilion Stripe + Belly Footer */}
      {footer && (
        <>
          <div className="h-[3px] w-full bg-[#D93829]" />
          <div className="bg-[#0E2D54]">{footer}</div>
        </>
      )}
    </div>
  );
};

