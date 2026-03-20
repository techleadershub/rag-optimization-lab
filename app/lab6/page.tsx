'use client';
import { useState } from 'react';
import LabLayout from '@/components/LabLayout';
import { NOVACORP_QUESTIONS } from '@/lib/novacorp-document';

type RerankResult = {
  id: number;
  text: string;
  initialScore: number;
  rerankScore: number | null;
  originalRank?: number;
};

function ScoreCompareBar({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] w-14 text-white/40 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${score * 100}%`, background: color }}
        />
      </div>
      <span className="text-[10px] font-mono w-8 text-right" style={{ color }}>{(score * 100).toFixed(0)}%</span>
    </div>
  );
}

function RankBadge({ rank, color }: { rank: number; color: string }) {
  return (
    <div
      className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-lg"
      style={{ background: color }}
    >
      #{rank}
    </div>
  );
}

function MoveBadge({ change }: { change: number }) {
  if (change === 0) return <span className="text-xs text-white/25 font-mono">→</span>;
  const up = change > 0;
  return (
    <span
      className="text-xs font-bold px-2 py-0.5 rounded-full"
      style={{
        background: up ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
        color: up ? '#4ade80' : '#f87171',
        border: `1px solid ${up ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
      }}
    >
      {up ? `↑ ${change}` : `↓ ${Math.abs(change)}`}
    </span>
  );
}

export default function Lab6() {
  const [query, setQuery] = useState('');
  const [initial, setInitial] = useState<RerankResult[]>([]);
  const [reranked, setReranked] = useState<RerankResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [note, setNote] = useState('');
  const [model, setModel] = useState('');

  async function rerank(q: string) {
    setQuery(q);
    setLoading(true);
    setSearched(false);
    setNote('');
    setModel('');
    try {
      const res = await fetch('/api/rerank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      setInitial(data.initial);
      setReranked(data.reranked);
      setSearched(true);
      if (data.note) setNote(data.note);
      if (data.model) setModel(data.model);
    } finally {
      setLoading(false);
    }
  }

  // Count how many results actually moved
  const movedCount = reranked.filter((item, i) => (item.originalRank ?? i + 1) !== i + 1).length;
  const biggestJump = reranked.reduce((max, item, i) => {
    const change = (item.originalRank ?? i + 1) - (i + 1);
    return Math.abs(change) > Math.abs(max) ? change : max;
  }, 0);

  return (
    <LabLayout>
      <div className="p-8 max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'rgba(168,85,247,0.15)', color: '#c084fc' }}>LAB 6</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Re-ranking</h1>
          <p className="text-white/50 text-sm max-w-2xl">
            Vector search retrieves fast but roughly. A cross-encoder re-ranker reads the query and each chunk
            <em> together</em>, scoring true relevance. Watch the order change — and notice which chunk jumps to the top.
          </p>
        </div>

        {/* How it works — two stage pipeline */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="lab-card p-5">
            <div className="text-xs text-white/40 uppercase tracking-widest mb-3">Stage 1 — Fast Retrieval</div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0" style={{ background: 'rgba(59,130,246,0.15)' }}>🧬</div>
              <div>
                <div className="text-sm font-semibold text-blue-400 mb-1">Bi-encoder (Vector Search)</div>
                <p className="text-xs text-white/45 leading-relaxed">
                  Embeds query and each chunk <strong className="text-white/60">separately</strong>. Very fast — can scan thousands of chunks in milliseconds. Retrieves top-10 candidates but lacks fine-grained understanding.
                </p>
              </div>
            </div>
          </div>
          <div className="lab-card p-5">
            <div className="text-xs text-white/40 uppercase tracking-widest mb-3">Stage 2 — Precision Re-ranking</div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0" style={{ background: 'rgba(168,85,247,0.15)' }}>🏆</div>
              <div>
                <div className="text-sm font-semibold text-purple-400 mb-1">Cross-encoder (HuggingFace)</div>
                <p className="text-xs text-white/45 leading-relaxed">
                  Reads query + chunk <strong className="text-white/60">together in one pass</strong>. Understands the relationship between them. Slower — but far more accurate at judging true relevance.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* HuggingFace badge */}
        <div className="mb-6 flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs"
          style={{ background: 'rgba(255,208,0,0.07)', border: '1px solid rgba(255,208,0,0.2)', color: '#fde68a' }}>
          <span>🤗</span>
          <span><strong>Free HuggingFace model</strong> · sentence-transformers/all-MiniLM-L6-v2 · No credit card · Runs via HuggingFace Inference API</span>
          <span className="ml-auto text-white/30">Add HF_TOKEN to .env.local for higher rate limits</span>
        </div>

        {note && (
          <div className="mb-4 p-3 rounded-lg text-xs flex items-start gap-2"
            style={{ background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.3)', color: '#fde047' }}>
            <span>⚠️</span>
            <span>{note}</span>
          </div>
        )}

        {/* Query */}
        <div className="flex flex-wrap gap-2 mb-4">
          {NOVACORP_QUESTIONS.map(q => (
            <button key={q} onClick={() => rerank(q)} disabled={loading}
              className={`px-3 py-1.5 rounded-full text-xs border transition-all cursor-pointer ${
                query === q ? 'border-purple-500/60 text-purple-300 bg-purple-500/10' : 'border-white/15 text-white/50 hover:border-purple-500/40'
              }`}>
              {q}
            </button>
          ))}
        </div>
        <div className="flex gap-3 mb-8">
          <input
            type="text" value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && query.trim() && rerank(query)}
            placeholder="Ask a question — watch what gets promoted after reranking..."
            className="flex-1 bg-white/05 border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-purple-500/50"
          />
          <button onClick={() => query.trim() && rerank(query)} disabled={loading || !query.trim()}
            className="px-5 py-2.5 rounded-lg text-sm font-medium transition-opacity disabled:opacity-40"
            style={{ background: 'rgba(168,85,247,0.8)', color: 'white' }}>
            {loading ? 'Re-ranking...' : 'Retrieve + Rerank'}
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-3 mb-8">
            <div className="flex items-center gap-3 text-sm" style={{ color: '#60a5fa' }}>
              <div className="w-4 h-4 border-2 border-blue-900 border-t-blue-400 rounded-full animate-spin" />
              Stage 1: Retrieving top-10 with OpenAI vector search...
            </div>
            <div className="flex items-center gap-3 text-sm" style={{ color: '#c084fc' }}>
              <div className="w-4 h-4 border-2 border-purple-900 border-t-purple-400 rounded-full animate-spin" style={{ animationDelay: '0.4s' }} />
              Stage 2: Re-ranking with HuggingFace cross-encoder...
            </div>
          </div>
        )}

        {/* Results */}
        {searched && !loading && (
          <>
            {/* Summary bar */}
            <div className="flex items-center gap-4 mb-6 px-5 py-3 rounded-xl"
              style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.25)' }}>
              <div className="text-2xl font-black text-purple-400">{movedCount}</div>
              <div className="text-sm text-white/60">of 5 results <strong className="text-white/80">changed position</strong> after re-ranking</div>
              {biggestJump !== 0 && (
                <div className="ml-auto text-sm text-white/50">
                  Biggest jump:{' '}
                  <span className={`font-bold ${biggestJump > 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {biggestJump > 0 ? `↑ ${biggestJump} spots` : `↓ ${Math.abs(biggestJump)} spots`}
                  </span>
                </div>
              )}
              {model && <div className="text-xs text-white/25 ml-4">via {model}</div>}
            </div>

            <div className="grid grid-cols-2 gap-8">

              {/* ── BEFORE ── */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2 h-2 rounded-full bg-blue-400" />
                  <span className="text-sm font-bold text-blue-400">Before Re-ranking</span>
                  <span className="text-xs text-white/30 ml-1">· vector cosine similarity</span>
                </div>
                <div className="space-y-3">
                  {initial.map((item, i) => (
                    <div key={item.id}
                      className="rounded-xl p-4 flex gap-3"
                      style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.18)' }}>
                      <RankBadge rank={i + 1} color="#2563eb" />
                      <div className="flex-1 min-w-0">
                        <ScoreCompareBar label="Vector" score={item.initialScore} color="#3b82f6" />
                        <p className="text-xs text-white/55 mt-2 leading-relaxed line-clamp-3">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── AFTER ── */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2 h-2 rounded-full bg-purple-400" />
                  <span className="text-sm font-bold text-purple-400">After Re-ranking</span>
                  <span className="text-xs text-white/30 ml-1">· HuggingFace cross-encoder</span>
                </div>
                <div className="space-y-3">
                  {reranked.map((item, newRank) => {
                    const oldRank = item.originalRank ?? newRank + 1;
                    const change = oldRank - (newRank + 1);
                    const moved = change !== 0;
                    return (
                      <div key={item.id}
                        className="rounded-xl p-4 flex gap-3 transition-all duration-500"
                        style={{
                          background: moved ? 'rgba(168,85,247,0.12)' : 'rgba(168,85,247,0.05)',
                          border: `1px solid ${moved ? 'rgba(168,85,247,0.45)' : 'rgba(168,85,247,0.18)'}`,
                        }}>
                        <div className="flex flex-col items-center gap-1 shrink-0">
                          <RankBadge rank={newRank + 1} color="#9333ea" />
                          <MoveBadge change={change} />
                          {moved && (
                            <span className="text-[9px] text-white/30 font-mono">was #{oldRank}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="space-y-1 mb-2">
                            <ScoreCompareBar label="Vector" score={item.initialScore} color="#3b82f6" />
                            <ScoreCompareBar
                              label="Rerank"
                              score={item.rerankScore ?? 0}
                              color="#a855f7"
                            />
                          </div>
                          <p className="text-xs leading-relaxed line-clamp-3"
                            style={{ color: moved ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.50)' }}>
                            {item.text}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Why this matters */}
            <div className="mt-6 lab-card p-5">
              <div className="text-xs text-white/40 uppercase tracking-widest mb-2">Why This Matters for RAG</div>
              <div className="grid grid-cols-3 gap-4 text-xs text-white/60 leading-relaxed">
                <div>
                  <span className="text-blue-400 font-semibold block mb-1">The problem</span>
                  RAG sends only the top-3 chunks to the LLM. If the truly relevant chunk is ranked #4 by vector search, your LLM never sees it.
                </div>
                <div>
                  <span className="text-purple-400 font-semibold block mb-1">The fix</span>
                  Re-ranking re-scores the top-10 candidates with a smarter model. The best chunk moves to #1 — and makes it into the LLM context.
                </div>
                <div>
                  <span className="text-green-400 font-semibold block mb-1">The result</span>
                  Better context → better answer. Re-ranking is often the single highest-ROI improvement in a RAG pipeline.
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </LabLayout>
  );
}
