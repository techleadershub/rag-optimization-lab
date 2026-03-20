'use client';

interface ChunkCardProps {
  id: number;
  text: string;
  score?: number;
  rank?: number;
  selected?: boolean;
  faded?: boolean;
  color?: string;
  badge?: string;
  metadata?: Record<string, unknown>;
}

export default function ChunkCard({ id, text, score, rank, selected, faded, color = '#22c55e', badge, metadata }: ChunkCardProps) {
  return (
    <div
      className={`chunk-card p-3 text-xs relative transition-all duration-500 ${
        selected ? 'selected' : faded ? 'faded' : ''
      }`}
      style={selected ? { borderColor: `${color}80`, background: `${color}10` } : undefined}
    >
      {rank !== undefined && (
        <div
          className="absolute -top-2 -left-2 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ background: selected ? color : '#333', color: selected ? '#000' : '#fff' }}
        >
          {rank}
        </div>
      )}
      {badge && (
        <div
          className="inline-block px-1.5 py-0.5 rounded text-xs font-mono mb-1"
          style={{ background: `${color}20`, color }}
        >
          {badge}
        </div>
      )}
      <div className="text-white/70 leading-relaxed line-clamp-4">{text}</div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-white/25 text-xs">Chunk #{id}</span>
        {score !== undefined && (
          <span className="font-mono text-xs font-bold" style={{ color: selected ? color : '#ffffff60' }}>
            {(score * 100).toFixed(1)}%
          </span>
        )}
      </div>
      {metadata?.coreSentence !== undefined && (
        <div className="mt-1.5 pt-1.5 border-t border-white/10 text-white/35 italic text-xs line-clamp-2">
          Core: {String(metadata.coreSentence)}
        </div>
      )}
    </div>
  );
}
