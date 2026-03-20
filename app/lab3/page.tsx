'use client';
import { useState } from 'react';
import LabLayout from '@/components/LabLayout';
import { NOVACORP_QUESTIONS } from '@/lib/novacorp-document';
import ScoreBar from '@/components/ScoreBar';

const MODELS = [
  {
    id: 'text-embedding-ada-002',
    label: 'Ada 002',
    color: '#ef4444',
    dims: 1536,
    description: 'Legacy (2022). Baseline quality.',
    cost: '$0.10 / 1M tokens',
  },
  {
    id: 'text-embedding-3-small',
    label: 'v3 Small',
    color: '#22c55e',
    dims: 1536,
    description: 'Latest small. 5× cheaper than Ada, better quality.',
    cost: '$0.02 / 1M tokens',
  },
  {
    id: 'text-embedding-3-large',
    label: 'v3 Large',
    color: '#a855f7',
    dims: 3072,
    description: 'Highest quality. Best for nuanced semantic tasks.',
    cost: '$0.13 / 1M tokens',
  },
];

type Result = { id: number; text: string; score: number };

export default function Lab3() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Record<string, Result[]>>({});
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function compare(q: string) {
    setQuery(q);
    setLoading(true);
    setSearched(false);
    try {
      const res = await fetch('/api/embedding-compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, models: MODELS.map(m => m.id) }),
      });
      const data = await res.json();
      setResults(data.results);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <LabLayout>
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'rgba(234,179,8,0.15)', color: '#fde047' }}>LAB 3</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Embedding Model Impact</h1>
          <p className="text-white/50 text-sm max-w-2xl">
            Same document, same query, three different embedding models. The model you choose changes what gets retrieved — and therefore what the LLM can answer.
          </p>
        </div>

        {/* Model cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {MODELS.map(m => (
            <div key={m.id} className="lab-card p-4" style={{ borderColor: `${m.color}30` }}>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full" style={{ background: m.color }} />
                <span className="text-sm font-bold" style={{ color: m.color }}>{m.label}</span>
              </div>
              <div className="text-xs text-white/50 mb-3">{m.description}</div>
              <div className="flex gap-3 text-xs">
                <span className="px-2 py-1 rounded font-mono" style={{ background: `${m.color}15`, color: m.color }}>{m.dims}D</span>
                <span className="px-2 py-1 rounded" style={{ background: 'rgba(255,255,255,0.05)', color: '#ffffff50' }}>{m.cost}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Query */}
        <div className="flex flex-wrap gap-2 mb-4">
          {NOVACORP_QUESTIONS.map(q => (
            <button key={q} onClick={() => compare(q)} disabled={loading}
              className="px-3 py-1.5 rounded-full text-xs border border-white/15 text-white/50 hover:border-yellow-500/40 hover:text-yellow-300 transition-all cursor-pointer">
              {q}
            </button>
          ))}
        </div>
        <div className="flex gap-3 mb-8">
          <input type="text" value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && query.trim() && compare(query)}
            placeholder="Ask a question to compare all three models..."
            className="flex-1 bg-white/05 border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-yellow-500/50"
          />
          <button onClick={() => query.trim() && compare(query)} disabled={loading || !query.trim()}
            className="px-5 py-2.5 rounded-lg text-sm font-medium"
            style={{ background: 'rgba(234,179,8,0.8)', color: '#000' }}>
            {loading ? 'Embedding...' : 'Compare Models'}
          </button>
        </div>

        {/* Results */}
        {loading && (
          <div className="flex items-center gap-3 text-white/30 text-sm py-8">
            <div className="w-5 h-5 border-2 border-white/20 border-t-yellow-500 rounded-full animate-spin" />
            Embedding query with 3 models simultaneously...
          </div>
        )}

        {searched && !loading && (
          <>
            <div className="grid grid-cols-3 gap-6">
              {MODELS.map(m => {
                const modelResults = results[m.id] || [];
                return (
                  <div key={m.id} className="lab-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-2 h-2 rounded-full" style={{ background: m.color }} />
                      <span className="text-sm font-bold" style={{ color: m.color }}>{m.label}</span>
                    </div>

                    <div className="space-y-4">
                      {modelResults.slice(0, 4).map((r, i) => (
                        <div key={r.id}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-white/30">#{i + 1}</span>
                            <ScoreBar score={r.score} color={m.color} showPercent={true} size="sm" />
                          </div>
                          <p className="text-xs text-white/55 leading-relaxed line-clamp-3 pl-4">{r.text}</p>
                        </div>
                      ))}
                    </div>

                    {/* Top score highlight */}
                    <div className="mt-4 pt-4 border-t border-white/10">
                      <div className="text-xs text-white/30 mb-1">Best match score</div>
                      <div className="text-2xl font-mono font-bold" style={{ color: m.color }}>
                        {modelResults[0] ? `${(modelResults[0].score * 100).toFixed(1)}%` : '—'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Insight */}
            <div className="mt-6 lab-card p-4">
              <div className="text-xs text-white/40 uppercase tracking-widest mb-2">Key Insight</div>
              <div className="text-sm text-white/70">
                Notice how the top-ranked chunks differ across models even for the same query. The <span className="text-purple-400">v3 Large</span> model
                generally finds more nuanced semantic matches, while <span className="text-red-400">Ada 002</span> may rank chunks differently.
                For production RAG, the embedding model is a critical choice — not an afterthought.
              </div>
            </div>
          </>
        )}
      </div>
    </LabLayout>
  );
}
