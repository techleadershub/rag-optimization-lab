'use client';

interface ScoreBarProps {
  score: number;
  label?: string;
  color?: string;
  showPercent?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function ScoreBar({ score, label, color = '#22c55e', showPercent = true, size = 'md' }: ScoreBarProps) {
  const pct = Math.round(score * 100);
  const height = size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-4' : 'h-2.5';

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex justify-between items-center mb-1">
          {label && <span className="text-xs text-white/50">{label}</span>}
          {showPercent && (
            <span className="text-xs font-mono font-bold" style={{ color }}>
              {pct}%
            </span>
          )}
        </div>
      )}
      <div className={`score-bar w-full ${height}`}>
        <div
          className={`${height} rounded-full transition-all duration-700 ease-out`}
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}
