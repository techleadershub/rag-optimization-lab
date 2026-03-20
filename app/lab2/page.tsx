'use client';
import { useState } from 'react';
import LabLayout from '@/components/LabLayout';
import { NOVACORP_QUESTIONS } from '@/lib/novacorp-document';

function ChunkModal({ text, label, index, color, onClose }: {
  text: string; label: string; index: number; color: string; onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl p-6 shadow-2xl"
        style={{ background: '#111827', border: `1px solid ${color}50` }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold" style={{ color }}>{label}</span>
            <span className="text-xs text-white/30 font-mono">Chunk {index + 1}</span>
            <span className="text-xs px-2 py-0.5 rounded font-mono"
              style={{ background: `${color}15`, color }}>{text.length} chars</span>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all text-lg cursor-pointer">
            ×
          </button>
        </div>
        <div className="rounded-xl p-4 text-sm text-white/80 leading-relaxed whitespace-pre-wrap overflow-y-auto max-h-96"
          style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
          {text}
        </div>
        <div className="mt-3 text-xs text-white/25 text-center">Click outside or × to close</div>
      </div>
    </div>
  );
}

const STRATEGIES = [
  {
    id: 'fixed-200',
    label: 'Fixed 200',
    color: '#f97316',
    description: 'Small chunks, some overlap. Good precision, may lose context.',
    badge: '200 chars · 20 overlap',
  },
  {
    id: 'fixed-500',
    label: 'Fixed 500',
    color: '#eab308',
    description: 'Medium chunks. Balanced — the sweet spot for many use cases.',
    badge: '500 chars · 50 overlap',
  },
  {
    id: 'fixed-1000',
    label: 'Fixed 1000',
    color: '#ef4444',
    description: 'Large chunks, no overlap. Like Lab 1 — too noisy.',
    badge: '1000 chars · no overlap',
  },
  {
    id: 'sentence-window',
    label: 'Sentence Window',
    color: '#22c55e',
    description: 'Each sentence is a chunk, embedded with surrounding context window.',
    badge: 'window=3 sentences',
  },
  {
    id: 'hierarchical',
    label: 'Hierarchical',
    color: '#a855f7',
    description: 'Parent sections + child subsections. Best structure preservation.',
    badge: 'parent + child chunks',
  },
];

export default function Lab2() {
  const [activeStrategy, setActiveStrategy] = useState('fixed-500');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Record<string, { id: number; text: string; score: number; metadata?: Record<string, unknown> }[]>>({});
  const [stats, setStats] = useState<Record<string, { count: number; avgLength: number; minLength: number; maxLength: number }>>({});
  const [previews, setPreviews] = useState<Record<string, { id: number; text: string; length: number }[]>>({});
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'preview' | 'search'>('preview');
  const [modal, setModal] = useState<{ text: string; index: number } | null>(null);

  async function loadPreview(stratId: string) {
    if (previews[stratId]) return;
    const res = await fetch('/api/chunking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strategy: stratId, previewOnly: true }),
    });
    const data = await res.json();
    setPreviews(p => ({ ...p, [stratId]: data.chunks }));
    setStats(s => ({ ...s, [stratId]: data.stats }));
  }

  async function searchAll(q: string) {
    setQuery(q);
    setLoading(true);
    setMode('search');
    try {
      const responses = await Promise.all(
        STRATEGIES.map(s =>
          fetch('/api/chunking', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ strategy: s.id, query: q }),
          }).then(r => r.json()).then(d => ({ id: s.id, results: d.results, stats: d.stats }))
        )
      );
      const r: typeof results = {};
      const st: typeof stats = {};
      for (const resp of responses) {
        r[resp.id] = resp.results;
        st[resp.id] = resp.stats;
      }
      setResults(r);
      setStats(st);
    } finally {
      setLoading(false);
    }
  }

  const strategy = STRATEGIES.find(s => s.id === activeStrategy)!;

  return (
    <LabLayout>
      {modal && (
        <ChunkModal
          text={modal.text}
          index={modal.index}
          label={strategy.label}
          color={strategy.color}
          onClose={() => setModal(null)}
        />
      )}
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'rgba(249,115,22,0.15)', color: '#fb923c' }}>LAB 2</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Chunking Strategies</h1>
          <p className="text-white/50 text-sm max-w-2xl">
            How you chunk your document fundamentally changes what gets retrieved. Compare 5 strategies on the same NovaCorp document.
          </p>
        </div>

        {/* Strategy selector */}
        <div className="flex gap-3 mb-6 flex-wrap">
          {STRATEGIES.map(s => (
            <button
              key={s.id}
              onClick={() => { setActiveStrategy(s.id); loadPreview(s.id); setMode('preview'); }}
              className="px-4 py-2 rounded-lg text-xs font-medium border transition-all cursor-pointer"
              style={{
                background: activeStrategy === s.id ? `${s.color}20` : 'rgba(255,255,255,0.03)',
                borderColor: activeStrategy === s.id ? `${s.color}60` : 'rgba(255,255,255,0.1)',
                color: activeStrategy === s.id ? s.color : '#ffffff60',
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Strategy info */}
        <div className="lab-card p-4 mb-6 flex items-center gap-4">
          <div className="w-2 h-8 rounded-full" style={{ background: strategy.color }} />
          <div>
            <div className="text-sm font-medium text-white">{strategy.label}</div>
            <div className="text-xs text-white/40">{strategy.description}</div>
          </div>
          <div className="ml-auto px-3 py-1 rounded text-xs font-mono"
            style={{ background: `${strategy.color}15`, color: strategy.color }}>
            {strategy.badge}
          </div>
          {stats[activeStrategy] && (
            <div className="flex gap-4 text-xs">
              <div><span className="text-white/30">Chunks:</span> <span className="text-white/70 font-mono">{stats[activeStrategy].count}</span></div>
              <div><span className="text-white/30">Avg len:</span> <span className="text-white/70 font-mono">{stats[activeStrategy].avgLength}</span></div>
            </div>
          )}
        </div>

        {/* Search bar */}
        <div className="flex gap-3 mb-6">
          <div className="flex gap-2 flex-wrap flex-1">
            {NOVACORP_QUESTIONS.slice(0, 4).map(q => (
              <button key={q} onClick={() => searchAll(q)} disabled={loading}
                className="px-3 py-1.5 rounded-full text-xs border border-white/15 text-white/50 hover:border-orange-500/40 hover:text-orange-300 transition-all cursor-pointer">
                {q}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-3 mb-8">
          <input
            type="text" value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && query.trim() && searchAll(query)}
            placeholder="Search the document with different chunking strategies..."
            className="flex-1 bg-white/05 border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-orange-500/50"
          />
          <button onClick={() => query.trim() && searchAll(query)} disabled={loading || !query.trim()}
            className="px-5 py-2.5 rounded-lg text-sm font-medium"
            style={{ background: 'rgba(249,115,22,0.8)', color: 'white' }}>
            {loading ? 'Searching...' : 'Compare All'}
          </button>
          <button onClick={() => { setMode('preview'); loadPreview(activeStrategy); }}
            className="px-5 py-2.5 rounded-lg text-sm font-medium border border-white/15 text-white/50 hover:text-white/80">
            Preview Chunks
          </button>
        </div>

        {/* Results grid */}
        {mode === 'search' && Object.keys(results).length > 0 && (
          <div className="grid grid-cols-5 gap-4">
            {STRATEGIES.map(s => (
              <div key={s.id} className="lab-card p-4">
                <div className="text-xs font-bold mb-1" style={{ color: s.color }}>{s.label}</div>
                <div className="text-xs text-white/30 mb-3">{stats[s.id]?.count} chunks · avg {stats[s.id]?.avgLength} chars</div>
                <div className="space-y-2">
                  {(results[s.id] || []).slice(0, 3).map((c, i) => (
                    <div key={c.id}
                      className="rounded p-2 text-xs cursor-pointer hover:opacity-80 transition-opacity"
                      style={{ background: `${s.color}10`, border: `1px solid ${s.color}30` }}
                      onClick={() => setModal({ text: c.text, index: i })}>
                      <div className="flex justify-between mb-1">
                        <span className="text-white/30">#{i + 1}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold" style={{ color: s.color }}>{(c.score * 100).toFixed(0)}%</span>
                          <span className="text-[9px] text-white/20">↗</span>
                        </div>
                      </div>
                      <p className="text-white/60 line-clamp-4 leading-relaxed">{c.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Preview mode */}
        {mode === 'preview' && (
          <div>
            <div className="text-xs text-white/30 mb-4 uppercase tracking-widest">
              First 12 chunks of: {strategy.label}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(previews[activeStrategy] || []).slice(0, 12).map((c, i) => (
                <div key={c.id}
                  className="chunk-card p-3 text-xs cursor-pointer hover:ring-1 transition-all"
                  style={{ ['--tw-ring-color' as string]: strategy.color }}
                  onClick={() => setModal({ text: c.text, index: i })}>
                  <div className="flex justify-between mb-2">
                    <span className="font-mono" style={{ color: strategy.color }}>Chunk {i + 1}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-white/25">{c.length} chars</span>
                      <span className="text-[10px] text-white/25 border border-white/15 px-1.5 py-0.5 rounded">click to expand</span>
                    </div>
                  </div>
                  <p className="text-white/60 line-clamp-5 leading-relaxed">{c.text}</p>
                </div>
              ))}
              {!previews[activeStrategy] && (
                <button onClick={() => loadPreview(activeStrategy)}
                  className="col-span-3 py-8 text-sm text-white/30 border border-dashed border-white/15 rounded-lg hover:text-white/50 cursor-pointer">
                  Click to load preview →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </LabLayout>
  );
}
