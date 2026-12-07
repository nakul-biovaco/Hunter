import React from 'react';

interface SavingsScoreGaugeProps {
  score: number; // 300 - 900
  grade: string;
  accentHex: string;
  size?: 'sm' | 'lg';
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 180) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

// 5 SAVESCORE tiers across 0..180 degrees (Hunter 350 Mumbai Yellow Edition Palette)
const BANDS = [
  { startScore: 300, endScore: 560, color: '#D91E2A' }, // Needs Focus (Crimson Red)
  { startScore: 560, endScore: 670, color: '#FF5E1A' }, // Fair (Signal Orange)
  { startScore: 670, endScore: 750, color: '#FFC700' }, // Good (Mumbai Yellow)
  { startScore: 750, endScore: 820, color: '#0047AB' }, // Excellent (Cobalt Blue)
  { startScore: 820, endScore: 900, color: '#121212' }, // Prime Elite (Stealth Black)
];

export const SavingsScoreGauge: React.FC<SavingsScoreGaugeProps> = ({
  score,
  grade,
  accentHex,
  size = 'lg',
}) => {
  const clamped = Math.max(300, Math.min(900, score));
  const pct = (clamped - 300) / 600;
  const pointerAngle = pct * 180; // 0 (left) to 180 (right)

  const cx = 120;
  const cy = 112;
  const radius = 86;
  const strokeWidth = size === 'sm' ? 14 : 15;

  const pointerPos = polarToCartesian(cx, cy, radius, pointerAngle);
  const needleTip = polarToCartesian(cx, cy, radius - 18, pointerAngle);

  return (
    <div className={`relative flex flex-col items-center ${size === 'sm' ? 'w-32' : 'w-full max-w-[280px] mx-auto'}`}>
      <svg
        viewBox="0 0 240 132"
        className="w-full h-auto overflow-visible"
        aria-label={`SAVESCORE ${clamped} out of 900`}
      >
        {/* Background subtle track */}
        <path
          d={describeArc(cx, cy, radius, 0, 180)}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth={strokeWidth + 4}
          strokeLinecap="round"
        />

        {/* Colored SAVESCORE band arcs */}
        {BANDS.map((band, idx) => {
          const sA = ((band.startScore - 300) / 600) * 180;
          const eA = ((band.endScore - 300) / 600) * 180;
          const gap = idx === 0 ? 0 : 1.8;
          return (
            <path
              key={band.startScore}
              d={describeArc(cx, cy, radius, sA + gap, eA)}
              fill="none"
              stroke={band.color}
              strokeWidth={strokeWidth}
              strokeLinecap="butt"
              opacity={0.9}
            />
          );
        })}

        {/* Active needle stem */}
        {size === 'lg' && (
          <>
            <line
              x1={cx}
              y1={cy}
              x2={needleTip.x}
              y2={needleTip.y}
              stroke="#0f172a"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="6.5" fill="#0f172a" />
            <circle cx={cx} cy={cy} r="2.8" fill="#ffffff" />
          </>
        )}

        {/* Outer indicator dot */}
        <circle
          cx={pointerPos.x}
          cy={pointerPos.y}
          r={size === 'sm' ? 6 : 7}
          fill="#ffffff"
          stroke={accentHex}
          strokeWidth={3.5}
        />

        {/* Scale labels (large gauge only) */}
        {size === 'lg' && (
          <>
            <text x="20" y="128" fontSize="10" fontWeight="700" fill="#64748b" textAnchor="middle">
              300
            </text>
            <text x="58" y="45" fontSize="9.5" fontWeight="600" fill="#94a3b8" textAnchor="middle">
              560
            </text>
            <text x="120" y="16" fontSize="9.5" fontWeight="600" fill="#94a3b8" textAnchor="middle">
              670
            </text>
            <text x="186" y="45" fontSize="9.5" fontWeight="600" fill="#94a3b8" textAnchor="middle">
              750
            </text>
            <text x="220" y="128" fontSize="10" fontWeight="700" fill="#121212" textAnchor="middle">
              900
            </text>
          </>
        )}

        {/* Center Score Readout for sm */}
        {size === 'sm' && (
          <text
            x={cx}
            y={cy - 10}
            fontSize="36"
            fontWeight="900"
            fill="#0f172a"
            textAnchor="middle"
            className="font-mono"
          >
            {clamped}
          </text>
        )}
      </svg>

      {size === 'lg' && (
        <div className="text-center -mt-3">
          <div className="text-[40px] leading-none font-black font-mono text-slate-900 tracking-tight">
            {clamped}
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            out of 900 · {grade}
          </p>
        </div>
      )}
    </div>
  );
};

