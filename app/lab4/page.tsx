'use client';
import { useState } from 'react';
import LabLayout from '@/components/LabLayout';
import ScoreBar from '@/components/ScoreBar';

type SearchResult = {
  id: number;
  text: string;
  vectorScore: number;
  bm25Score: number;
  hybridScore: number;
};

const SUGGESTED = [
  { q: 'time off policy', note: 'Try α=1.0 — semantic wins', hint: 'vector' },
  { q: 'exercise reimbursement', note: 'Keyword fails · semantic finds gym benefit', hint: 'vector' },
  { q: 'remote work', note: 'Both approaches find it', hint: 'both' },
  { q: 'How do I apply for paternity leave?', note: 'Full semantic question', hint: 'vector' },
  { q: 'W-77B form', note: 'Try α=0.0 — keyword wins', hint: 'keyword' },
];

const ALGORITHM_CARDS = [
  {
    color: '#3b82f6',
    bgColor: 'rgba(59,130,246,0.08)',
    borderColor: 'rgba(59,130,246,0.25)',
    glowClass: 'glow-blue',
    badge: 'VECTOR SEARCH',
    badgeBg: 'rgba(59,130,246,0.15)',
    title: 'Understands meaning',
    body: [
      'Converts your query into 1,536 numbers (a vector embedding using OpenAI).',
      'Finds chunks whose vectors point in the same direction — even if the words differ.',
    ],
    pros: ['"time off" finds "annual leave"', '"vacation days" finds "PTO policy"'],
    cons: ['Misses exact keyword matches like "W-77B"', 'Can return vague semantic neighbors'],
  },
  {
    color: '#f97316',
    bgColor: 'rgba(249,115,22,0.08)',
    borderColor: 'rgba(249,115,22,0.25)',
    glowClass: 'glow-orange',
    badge: 'BM25 KEYWORD',
    badgeBg: 'rgba(249,115,22,0.15)',
    title: 'Counts exact words',
    body: [
      'Scores each chunk by how often your exact words appear (TF), boosted when those words are rare across all chunks (IDF).',
      'Runs entirely in your browser — pure JavaScript, no Elasticsearch, no server.',
    ],
    pros: ['"W-77B form" finds exact form name', 'Fast, explainable, zero AI cost'],
    cons: ['"time off" misses "annual leave"', 'Synonyms and paraphrases score zero'],
  },
  {
    color: '#22c55e',
    bgColor: 'rgba(34,197,94,0.08)',
    borderColor: 'rgba(34,197,94,0.25)',
    glowClass: 'glow-green',
    badge: 'HYBRID = BEST OF BOTH',
    badgeBg: 'rgba(34,197,94,0.15)',
    title: 'Weighted combination',
    body: [
      'Blends both scores using a single parameter α (alpha):',
      'hybrid = α × vector_score + (1−α) × bm25_score',
    ],
    pros: ['Catches exact keywords AND semantic matches', 'Fixed α = 0.5 here. Tune it in Lab 5.'],
    cons: ['Requires both embeddings and BM25 index', 'α needs tuning per use-case'],
    isFormula: true,
  },
];

function AlgorithmCard({ card }: { card: typeof ALGORITHM_CARDS[0] }) {
  return (
    <div
      className="lab-card p-5 flex flex-col gap-3 transition-all duration-300"
      style={{ borderColor: card.borderColor, background: card.bgColor }}
    >
      <div className="flex items-center gap-2">
        <span
          className="text-xs font-bold px-2 py-0.5 rounded"
          style={{ background: card.badgeBg, color: card.color }}
        >
          {card.badge}
        </span>
      </div>
      <div className="text-white/80 text-sm font-semibold">{card.title}</div>
      <div className="space-y-1.5">
        {card.body.map((line, i) => (
          <p
            key={i}
            className={`text-xs leading-relaxed ${
              card.isFormula && i === 1
                ? 'font-mono px-2 py-1 rounded text-center'
                : 'text-white/55'
            }`}
            style={
              card.isFormula && i === 1
                ? { background: 'rgba(255,255,255,0.05)', color: card.color }
                : {}
            }
          >
            {line}
          </p>
        ))}
      </div>
      <div className="border-t border-white/08 pt-3 space-y-1">
        {card.pros.map((p) => (
          <div key={p} className="flex items-start gap-1.5 text-xs text-white/55">
            <span style={{ color: card.color }} className="mt-0.5 flex-shrink-0">✓</span>
            <span>{p}</span>
          </div>
        ))}
        {card.cons.map((c) => (
          <div key={c} className="flex items-start gap-1.5 text-xs text-white/35">
            <span className="mt-0.5 flex-shrink-0 text-white/25">✗</span>
            <span>{c}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResultCard({
  rank,
  result,
  scoreKey,
  color,
}: {
  rank: number;
  result: SearchResult;
  scoreKey: keyof SearchResult;
  color: string;
}) {
  const score = result[scoreKey] as number;
  return (
    <div
      className="rounded-xl p-3 text-xs transition-all duration-300"
      style={{
        background: `${color}06`,
        border: `1px solid ${color}22`,
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <span
          className="text-xs font-bold w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}18`, color }}
        >
          {rank}
        </span>
        <div className="flex-1">
          <ScoreBar score={score} color={color} showPercent size="sm" />
        </div>
      </div>
      <p className="text-white/55 leading-relaxed line-clamp-3 pl-7">{result.text}</p>
    </div>
  );
}

function ObservationPanel({ vectorOnly, bm25Only, hybrid }: {
  vectorOnly: SearchResult[];
  bm25Only: SearchResult[];
  hybrid: SearchResult[];
}) {
  const vectorIds = new Set(vectorOnly.map((r) => r.id));
  const bm25Ids = new Set(bm25Only.map((r) => r.id));
  const hybridIds = new Set(hybrid.map((r) => r.id));

  const vectorOnlyIds = [...vectorIds].filter((id) => !bm25Ids.has(id));
  const bm25OnlyIds = [...bm25Ids].filter((id) => !vectorIds.has(id));
  const allThreeIds = [...hybridIds].filter((id) => vectorIds.has(id) && bm25Ids.has(id));
  const hybridExclusiveIds = [...hybridIds].filter((id) => !vectorIds.has(id) && !bm25Ids.has(id));

  const observations: { color: string; text: string }[] = [];

  if (vectorOnlyIds.length > 0) {
    observations.push({
      color: '#3b82f6',
      text: `Vector found ${vectorOnlyIds.length} result${vectorOnlyIds.length > 1 ? 's' : ''} via semantic meaning that BM25 keyword matching missed entirely.`,
    });
  }
  if (bm25OnlyIds.length > 0) {
    observations.push({
      color: '#f97316',
      text: `BM25 found ${bm25OnlyIds.length} result${bm25OnlyIds.length > 1 ? 's' : ''} via exact keyword matches that Vector search ranked below the top 4.`,
    });
  }
  if (allThreeIds.length > 0) {
    observations.push({
      color: '#22c55e',
      text: `${allThreeIds.length} result${allThreeIds.length > 1 ? 's' : ''} appeared in ALL three columns — both approaches agree these are highly relevant.`,
    });
  }
  if (hybridExclusiveIds.length > 0) {
    observations.push({
      color: '#22c55e',
      text: `Hybrid surfaced ${hybridExclusiveIds.length} result${hybridExclusiveIds.length > 1 ? 's' : ''} not in the top 4 of either individual method — the combined score elevated them.`,
    });
  }
  if (observations.length === 0) {
    observations.push({
      color: '#a3a3a3',
      text: 'All three methods returned the same top results for this query. Try a more specific or ambiguous query to see the differences.',
    });
  }

  return (
    <div className="mt-6 lab-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="text-xs font-bold uppercase tracking-widest text-white/35">Observations</div>
        <div className="flex-1 border-t border-white/08" />
      </div>
      <div className="space-y-2">
        {observations.map((obs, i) => (
          <div key={i} className="flex items-start gap-3 text-sm">
            <div
              className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
              style={{ background: obs.color }}
            />
            <p className="text-white/60 leading-relaxed">{obs.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-3 border-t border-white/08 text-xs text-white/35">
        Ready to tune the balance?{' '}
        <span className="text-cyan-400 font-medium">Adjust α in Lab 5 →</span>
      </div>
    </div>
  );
}

export default function Lab4() {
  const [query, setQuery] = useState('');
  const [vectorOnly, setVectorOnly] = useState<SearchResult[]>([]);
  const [bm25Only, setBm25Only] = useState<SearchResult[]>([]);
  const [hybrid, setHybrid] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function search(q: string) {
    setQuery(q);
    setLoading(true);
    setSearched(false);
    try {
      const res = await fetch('/api/hybrid-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, alpha: 0.5, topK: 5 }),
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

  const columns = [
    { title: 'Vector Only', results: vectorOnly, color: '#3b82f6', scoreKey: 'vectorScore' as const, badge: 'SEMANTIC', desc: 'Ranked by cosine similarity of embeddings' },
    { title: 'BM25 Only', results: bm25Only, color: '#f97316', scoreKey: 'bm25Score' as const, badge: 'KEYWORD', desc: 'Ranked by term frequency × inverse doc frequency' },
    { title: 'Hybrid (α = 0.5)', results: hybrid, color: '#22c55e', scoreKey: 'hybridScore' as const, badge: 'COMBINED', desc: '50% vector + 50% BM25 — equal weight' },
  ];

  return (
    <LabLayout>
      <div className="p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span
              className="text-xs font-mono px-2 py-1 rounded font-bold"
              style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa' }}
            >
              LAB 4
            </span>
            <span className="text-white/20 text-xs">|</span>
            <span className="text-white/35 text-xs">Hybrid Search</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Three Ways to Search</h1>
          <p className="text-white/45 text-sm max-w-2xl leading-relaxed">
            Every search strategy has blind spots. See exactly what each approach finds — and misses —
            then understand why Hybrid captures the best of both.
          </p>
        </div>

        {/* Algorithm cards — always visible */}
        <div className="grid grid-cols-3 gap-4 mb-5">
          {ALGORITHM_CARDS.map((card) => (
            <AlgorithmCard key={card.badge} card={card} />
          ))}
        </div>

        {/* BM25 browser badge */}
        <div
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl mb-8 text-xs"
          style={{
            background: 'rgba(249,115,22,0.07)',
            border: '1px solid rgba(249,115,22,0.18)',
          }}
        >
          <span className="text-lg">📚</span>
          <span className="text-orange-300/80">
            <span className="font-semibold text-orange-300">BM25 runs entirely in your browser</span>
            {' '}· Pure JavaScript · No Elasticsearch · No server required · Index built from the same chunks as vector search
          </span>
        </div>

        {/* Suggested queries */}
        <div className="mb-4">
          <div className="text-xs text-white/30 uppercase tracking-widest mb-3">
            Try these to see the difference:
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED.map((s) => (
              <button
                key={s.q}
                onClick={() => search(s.q)}
                disabled={loading}
                className="px-3 py-2 rounded-lg text-xs border text-left transition-all hover:border-blue-500/40 cursor-pointer disabled:opacity-50"
                style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.12)' }}
              >
                <div className="text-white/75 mb-0.5 font-medium">{s.q}</div>
                <div className="text-white/28">{s.note}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Search bar */}
        <div className="flex gap-3 mb-8">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && query.trim() && search(query)}
            placeholder="Search and compare Vector vs BM25 vs Hybrid..."
            className="flex-1 border rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-blue-500/50 transition-colors"
            style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.12)' }}
          />
          <button
            onClick={() => query.trim() && search(query)}
            disabled={loading || !query.trim()}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-40 cursor-pointer"
            style={{ background: 'rgba(59,130,246,0.85)', color: 'white' }}
          >
            {loading ? 'Searching...' : 'Compare'}
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center gap-3 text-white/30 text-sm py-8">
            <div className="w-5 h-5 border-2 border-white/15 border-t-blue-500 rounded-full animate-spin" />
            Running all three search strategies in parallel...
          </div>
        )}

        {/* Results */}
        {searched && !loading && (
          <>
            <div className="grid grid-cols-3 gap-5">
              {columns.map((col) => (
                <div key={col.title} className="lab-card p-5 flex flex-col" style={{ borderColor: `${col.color}22` }}>
                  {/* Column header */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded"
                        style={{ background: `${col.color}18`, color: col.color }}
                      >
                        {col.badge}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white/85 mt-2">{col.title}</div>
                    <div className="text-xs text-white/30 mt-0.5">{col.desc}</div>
                  </div>

                  {/* Results */}
                  <div className="space-y-2.5 flex-1">
                    {col.results.slice(0, 4).map((r, i) => (
                      <ResultCard
                        key={r.id}
                        rank={i + 1}
                        result={r}
                        scoreKey={col.scoreKey}
                        color={col.color}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <ObservationPanel vectorOnly={vectorOnly} bm25Only={bm25Only} hybrid={hybrid} />
          </>
        )}
      </div>
    </LabLayout>
  );
}
