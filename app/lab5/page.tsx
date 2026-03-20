'use client';
import { useState, useCallback } from 'react';
import LabLayout from '@/components/LabLayout';

type SearchResult = {
  id: number;
  text: string;
  vectorScore: number;
  bm25Score: number;
  hybridScore: number;
};

const PRESET_QUERIES = [
  { q: 'W-77B form submission', label: 'W-77B form', hint: 'Try α = 0.0', hintDetail: 'pure keyword wins here', suggestAlpha: 0.0 },
  { q: 'time off policy', label: 'time off', hint: 'Try α = 1.0', hintDetail: 'pure semantic wins here', suggestAlpha: 1.0 },
  { q: 'How do I apply for paternity leave?', label: 'paternity leave', hint: 'Try α = 0.6', hintDetail: 'balanced works well', suggestAlpha: 0.6 },
  { q: 'exercise reimbursement', label: 'exercise reimbursement', hint: 'Try α = 0.8', hintDetail: 'semantic finds gym benefit', suggestAlpha: 0.8 },
  { q: 'remote work from home', label: 'remote work', hint: 'Try α = 0.5', hintDetail: 'both methods agree', suggestAlpha: 0.5 },
];

function getAlphaLabel(alpha: number) {
  if (alpha === 0) return 'Pure BM25';
  if (alpha === 1) return 'Pure Vector';
  if (alpha < 0.25) return 'BM25-heavy';
  if (alpha > 0.75) return 'Vector-heavy';
  return 'Balanced';
}

function getAlphaColor(alpha: number) {
  if (alpha < 0.3) return '#f97316';
  if (alpha > 0.7) return '#3b82f6';
  return '#22c55e';
}

function getAlphaDescription(alpha: number) {
  const vectorPct = Math.round(alpha * 100);
  const bm25Pct = 100 - vectorPct;
  if (alpha === 0) return 'Giving 100% weight to exact keywords — ignoring semantic meaning entirely';
  if (alpha === 1) return 'Giving 100% weight to semantic meaning — ignoring exact keyword matches entirely';
  if (alpha < 0.25) return `Giving ${vectorPct}% weight to semantic meaning, ${bm25Pct}% to exact keywords — keyword-dominated`;
  if (alpha > 0.75) return `Giving ${vectorPct}% weight to semantic meaning, ${bm25Pct}% to exact keywords — semantics-dominated`;
  return `Giving ${vectorPct}% weight to semantic meaning, ${bm25Pct}% to exact keywords`;
}

/* ─── Weight Mixer Panel ──────────────────────────────────────────────── */
function WeightMixerPanel({ alpha }: { alpha: number }) {
  const vectorPct = Math.round(alpha * 100);
  const bm25Pct = 100 - vectorPct;
  const alphaColor = getAlphaColor(alpha);

  return (
    <div
      className="lab-card p-5 mb-6"
      style={{ borderColor: `${alphaColor}30`, background: `${alphaColor}06` }}
    >
      <div className="text-xs font-bold uppercase tracking-widest text-white/35 mb-4">
        Weight Mixer
      </div>
      <div className="space-y-4">
        {/* BM25 bar */}
        <div className="flex items-center gap-4">
          <div className="w-24 text-xs font-semibold text-orange-400 flex-shrink-0">BM25</div>
          <div className="flex-1 relative h-5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${bm25Pct}%`, background: 'linear-gradient(to right, #f97316, #fb923c)' }}
            />
          </div>
          <div
            className="w-10 text-right text-sm font-mono font-bold transition-all duration-300"
            style={{ color: '#f97316' }}
          >
            {bm25Pct}%
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-white/25 pl-24">
          <span>keyword weight</span>
        </div>

        {/* Vector bar */}
        <div className="flex items-center gap-4">
          <div className="w-24 text-xs font-semibold text-blue-400 flex-shrink-0">Vector</div>
          <div className="flex-1 relative h-5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{ width: `${vectorPct}%`, background: 'linear-gradient(to right, #3b82f6, #60a5fa)' }}
            />
          </div>
          <div
            className="w-10 text-right text-sm font-mono font-bold transition-all duration-300"
            style={{ color: '#3b82f6' }}
          >
            {vectorPct}%
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-white/25 pl-24">
          <span>semantic weight</span>
        </div>
      </div>

      {/* Formula line */}
      <div
        className="mt-4 pt-4 border-t font-mono text-xs text-center rounded-lg py-2.5"
        style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.04)' }}
      >
        <span className="text-white/40">hybrid = </span>
        <span className="font-bold" style={{ color: '#3b82f6' }}>{alpha.toFixed(2)} × vector</span>
        <span className="text-white/40"> + </span>
        <span className="font-bold" style={{ color: '#f97316' }}>{(1 - alpha).toFixed(2)} × bm25</span>
      </div>
    </div>
  );
}

/* ─── Per-result Hybrid Calculation Card ─────────────────────────────── */
function HybridCalcCard({ result, alpha, rank }: { result: SearchResult; alpha: number; rank: number }) {
  const vContrib = alpha * result.vectorScore;
  const bContrib = (1 - alpha) * result.bm25Score;
  const hybrid = vContrib + bContrib;

  // Stacked bar widths — scale to fit 100% of the bar total
  const maxBarScore = Math.max(hybrid, 0.01);
  const vWidth = (vContrib / maxBarScore) * 100;
  const bWidth = (bContrib / maxBarScore) * 100;

  const alphaColor = getAlphaColor(alpha);

  return (
    <div
      className="rounded-xl p-4 text-xs transition-all duration-300"
      style={{
        background: `${alphaColor}07`,
        border: `1px solid ${alphaColor}25`,
      }}
    >
      {/* Title row */}
      <div className="flex items-start gap-2 mb-3">
        <span
          className="text-xs font-bold w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ background: `${alphaColor}20`, color: alphaColor }}
        >
          {rank}
        </span>
        <p className="text-white/70 leading-relaxed line-clamp-2 font-medium">{result.text}</p>
      </div>

      {/* Components */}
      <div className="pl-7 space-y-2">
        <div className="text-white/30 text-xs uppercase tracking-wider mb-2">Components:</div>

        {/* Vector row */}
        <div className="flex items-center gap-2">
          <span className="text-blue-400 w-14 font-semibold">Vector</span>
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${result.vectorScore * 100}%`, background: '#3b82f6' }}
            />
          </div>
          <span className="text-blue-400 font-mono w-8 text-right">{Math.round(result.vectorScore * 100)}%</span>
          <span className="text-white/30 font-mono">× {alpha.toFixed(2)}</span>
          <span className="text-white/55 font-mono w-14 text-right">= {vContrib.toFixed(3)}</span>
        </div>

        {/* BM25 row */}
        <div className="flex items-center gap-2">
          <span className="text-orange-400 w-14 font-semibold">BM25</span>
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${result.bm25Score * 100}%`, background: '#f97316' }}
            />
          </div>
          <span className="text-orange-400 font-mono w-8 text-right">{Math.round(result.bm25Score * 100)}%</span>
          <span className="text-white/30 font-mono">× {(1 - alpha).toFixed(2)}</span>
          <span className="text-white/55 font-mono w-14 text-right">= {bContrib.toFixed(3)}</span>
        </div>

        {/* Divider */}
        <div className="border-t my-2" style={{ borderColor: 'rgba(255,255,255,0.08)' }} />

        {/* Stacked bar */}
        <div className="flex items-center gap-2">
          <span className="font-semibold w-14" style={{ color: alphaColor }}>Hybrid</span>
          <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div className="h-full flex transition-all duration-500">
              <div
                className="h-full transition-all duration-500"
                style={{ width: `${bWidth}%`, background: '#f97316' }}
                title={`BM25 contribution: ${bContrib.toFixed(3)}`}
              />
              <div
                className="h-full transition-all duration-500"
                style={{ width: `${vWidth}%`, background: '#3b82f6' }}
                title={`Vector contribution: ${vContrib.toFixed(3)}`}
              />
            </div>
          </div>
          <span className="font-mono font-bold w-14 text-right transition-all duration-300" style={{ color: alphaColor }}>
            {hybrid.toFixed(3)}
          </span>
        </div>

        {/* Equation */}
        <div
          className="text-xs font-mono text-center py-1.5 rounded mt-2"
          style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.4)' }}
        >
          {alpha.toFixed(2)} × {(result.vectorScore).toFixed(2)} + {(1 - alpha).toFixed(2)} × {(result.bm25Score).toFixed(2)}{' '}
          ={' '}
          <span style={{ color: alphaColor }} className="font-bold">
            {hybrid.toFixed(3)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ─── Simple reference column card ──────────────────────────────────── */
function RefCard({
  rank,
  result,
  scoreKey,
  color,
}: {
  rank: number;
  result: SearchResult;
  scoreKey: 'vectorScore' | 'bm25Score';
  color: string;
}) {
  const score = result[scoreKey];
  return (
    <div
      className="rounded-xl p-3 text-xs transition-all duration-300"
      style={{ background: `${color}06`, border: `1px solid ${color}20` }}
    >
      <div className="flex items-center gap-2 mb-2">
        <span
          className="text-xs font-bold w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}18`, color }}
        >
          {rank}
        </span>
        <div className="flex-1">
          <div className="flex justify-between items-center mb-1">
            <div className="score-bar flex-1 h-1.5 mr-2">
              <div
                className="h-1.5 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${Math.round(score * 100)}%`, background: color }}
              />
            </div>
            <span className="text-xs font-mono font-bold flex-shrink-0" style={{ color }}>
              {Math.round(score * 100)}%
            </span>
          </div>
        </div>
      </div>
      <p className="text-white/50 leading-relaxed line-clamp-3 pl-7">{result.text}</p>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────────────────── */
export default function Lab5() {
  const [query, setQuery] = useState('time off policy');
  const [alpha, setAlpha] = useState(0.5);
  const [vectorOnly, setVectorOnly] = useState<SearchResult[]>([]);
  const [bm25Only, setBm25Only] = useState<SearchResult[]>([]);
  const [hybrid, setHybrid] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function search(q: string, a: number) {
    setLoading(true);
    try {
      const res = await fetch('/api/hybrid-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, alpha: a, topK: 5 }),
      });
      const data = await res.json();
      setVectorOnly(data.vectorOnly);
      setBm25Only(data.bm25Only);
      setHybrid(data.hybrid);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  const handleAlphaChange = useCallback(
    (val: number) => {
      setAlpha(val);
      if (searched && query) search(query, val);
    },
    [searched, query],
  );

  const alphaColor = getAlphaColor(alpha);
  const alphaLabel = getAlphaLabel(alpha);

  return (
    <LabLayout>
      <div className="p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span
              className="text-xs font-mono px-2 py-1 rounded font-bold"
              style={{ background: 'rgba(6,182,212,0.15)', color: '#22d3ee' }}
            >
              LAB 5
            </span>
            <span className="text-white/20 text-xs">|</span>
            <span className="text-white/35 text-xs">Hybrid Ratio Tuning</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Tune the Alpha</h1>
          <p className="text-white/45 text-sm max-w-2xl leading-relaxed">
            The α parameter decides how much each search method contributes to the final score. Move the slider and watch
            every result recalculate in real time — with the math shown for each one.
          </p>
        </div>

        {/* ── Alpha Slider ────────────────────────────────────────────── */}
        <div className="lab-card p-6 mb-6" style={{ borderColor: `${alphaColor}30` }}>
          {/* Labels row */}
          <div className="flex justify-between text-xs mb-2">
            <span className="text-orange-400 font-semibold">Pure BM25 (0.0)</span>
            <span className="text-green-400 font-semibold">Balanced (0.5)</span>
            <span className="text-blue-400 font-semibold">Pure Vector (1.0)</span>
          </div>

          {/* Gradient track + range input */}
          <div className="relative h-8 mb-1">
            {/* Gradient track */}
            <div
              className="absolute top-3 left-0 right-0 h-3 rounded-full"
              style={{ background: 'linear-gradient(to right, #f97316, #22c55e, #3b82f6)' }}
            />
            {/* Thumb marker */}
            <div
              className="absolute top-1.5 w-6 h-6 rounded-full border-2 border-white shadow-lg -translate-x-1/2 transition-all duration-300 pointer-events-none"
              style={{
                left: `${alpha * 100}%`,
                background: alphaColor,
                boxShadow: `0 0 12px ${alphaColor}88`,
              }}
            />
            {/* Range input (invisible, sits on top) */}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={alpha}
              onChange={(e) => handleAlphaChange(parseFloat(e.target.value))}
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>

          {/* Tick marks */}
          <div className="flex justify-between text-xs text-white/20 px-0 mb-4">
            <span>0.0</span>
            <span>0.25</span>
            <span>0.5</span>
            <span>0.75</span>
            <span>1.0</span>
          </div>

          {/* Big alpha display + description */}
          <div className="flex items-center justify-between">
            <div>
              <div
                className="text-5xl font-mono font-black transition-all duration-300"
                style={{ color: alphaColor }}
              >
                {alpha.toFixed(2)}
              </div>
              <div
                className="text-sm font-semibold mt-1 transition-all duration-300"
                style={{ color: alphaColor }}
              >
                {alphaLabel}
              </div>
            </div>
            <div className="text-right max-w-xs">
              <div className="text-xs text-white/50 leading-relaxed transition-all duration-300">
                {getAlphaDescription(alpha)}
              </div>
            </div>
          </div>
        </div>

        {/* Weight Mixer */}
        <WeightMixerPanel alpha={alpha} />

        {/* Preset query buttons */}
        <div className="mb-4">
          <div className="text-xs text-white/30 uppercase tracking-widest mb-3">
            Preset queries — each works best at a different α:
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_QUERIES.map((p) => (
              <button
                key={p.q}
                onClick={() => {
                  setQuery(p.q);
                  search(p.q, alpha);
                }}
                disabled={loading}
                className={`px-3 py-2 rounded-lg text-xs border text-left transition-all cursor-pointer disabled:opacity-50 ${
                  query === p.q
                    ? 'border-cyan-500/50 bg-cyan-500/10'
                    : 'hover:border-white/25'
                }`}
                style={
                  query === p.q
                    ? {}
                    : { background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.12)' }
                }
              >
                <div className={`font-medium mb-0.5 ${query === p.q ? 'text-cyan-300' : 'text-white/70'}`}>
                  {p.label}
                </div>
                <div className="text-white/30">
                  <span
                    className="font-semibold"
                    style={{ color: getAlphaColor(p.suggestAlpha) }}
                  >
                    {p.hint}
                  </span>
                  {' '}— {p.hintDetail}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Search input */}
        <div className="flex gap-3 mb-8">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && query.trim() && search(query, alpha)}
            placeholder="Enter query and move slider to tune α..."
            className="flex-1 border rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-cyan-500/50 transition-colors"
            style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.12)' }}
          />
          <button
            onClick={() => query.trim() && search(query, alpha)}
            disabled={loading || !query.trim()}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-40 cursor-pointer"
            style={{ background: 'rgba(6,182,212,0.8)', color: 'white' }}
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center gap-3 text-white/30 text-sm py-4">
            <div
              className="w-4 h-4 border-2 border-white/20 border-t-cyan-500 rounded-full animate-spin"
              style={{ borderTopColor: alphaColor }}
            />
            Recomputing with α = {alpha.toFixed(2)}...
          </div>
        )}

        {/* Results grid */}
        {searched && !loading && (
          <>
            <div className="grid grid-cols-3 gap-5">
              {/* Vector Reference */}
              <div className="lab-card p-5" style={{ borderColor: 'rgba(59,130,246,0.20)' }}>
                <div className="mb-4">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded"
                    style={{ background: 'rgba(59,130,246,0.15)', color: '#3b82f6' }}
                  >
                    VECTOR REFERENCE
                  </span>
                  <div className="text-sm font-bold text-white/85 mt-2">Vector Only</div>
                  <div className="text-xs text-white/30 mt-0.5">Pure semantic — cosine similarity</div>
                </div>
                <div className="space-y-2.5">
                  {vectorOnly.slice(0, 4).map((r, i) => (
                    <RefCard key={r.id} rank={i + 1} result={r} scoreKey="vectorScore" color="#3b82f6" />
                  ))}
                </div>
              </div>

              {/* Hybrid — center column with calculation detail */}
              <div className="lab-card p-5" style={{ borderColor: `${alphaColor}30` }}>
                <div className="mb-4">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded transition-all duration-300"
                    style={{ background: `${alphaColor}18`, color: alphaColor }}
                  >
                    HYBRID RESULTS
                  </span>
                  <div className="text-sm font-bold text-white/85 mt-2">
                    Hybrid (α = {alpha.toFixed(2)})
                  </div>
                  <div className="text-xs text-white/30 mt-0.5">
                    {Math.round(alpha * 100)}% vector + {Math.round((1 - alpha) * 100)}% BM25
                  </div>
                </div>
                <div className="space-y-3">
                  {hybrid.slice(0, 4).map((r, i) => (
                    <HybridCalcCard key={r.id} result={r} alpha={alpha} rank={i + 1} />
                  ))}
                </div>
              </div>

              {/* BM25 Reference */}
              <div className="lab-card p-5" style={{ borderColor: 'rgba(249,115,22,0.20)' }}>
                <div className="mb-4">
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded"
                    style={{ background: 'rgba(249,115,22,0.15)', color: '#f97316' }}
                  >
                    BM25 REFERENCE
                  </span>
                  <div className="text-sm font-bold text-white/85 mt-2">BM25 Only</div>
                  <div className="text-xs text-white/30 mt-0.5">Pure keyword — TF × IDF scoring</div>
                </div>
                <div className="space-y-2.5">
                  {bm25Only.slice(0, 4).map((r, i) => (
                    <RefCard key={r.id} rank={i + 1} result={r} scoreKey="bm25Score" color="#f97316" />
                  ))}
                </div>
              </div>
            </div>

            {/* Tip panel */}
            <div className="mt-6 lab-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="text-xs font-bold uppercase tracking-widest text-white/35">Finding the Sweet Spot</div>
                <div className="flex-1 border-t border-white/08" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-xs text-white/55">
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 rounded-full bg-orange-400 mt-1 flex-shrink-0" />
                  <p>
                    Try <span className="text-orange-300 font-semibold">"W-77B form"</span> at α=0.0 and α=1.0.
                    Watch BM25 win at 0.0 — it knows the exact form name.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-400 mt-1 flex-shrink-0" />
                  <p>
                    Try <span className="text-blue-300 font-semibold">"time off policy"</span> at α=1.0.
                    Vector finds "annual leave" even though the words don't match.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-400 mt-1 flex-shrink-0" />
                  <p>
                    Most production RAG systems start at α=0.6–0.7. The middle column shows you exactly why each result scored what it did.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </LabLayout>
  );
}
