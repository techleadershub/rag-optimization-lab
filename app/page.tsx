'use client';
import Link from 'next/link';

const labs = [
  {
    id: 1,
    path: '/lab1',
    icon: '⚠️',
    color: '#ef4444',
    title: 'Basic RAG & Why It Fails',
    desc: 'Start with poor defaults. See mediocre retrieval with large chunks, no overlap, and only 2 retrieved chunks.',
    tag: 'Baseline',
  },
  {
    id: 2,
    path: '/lab2',
    icon: '✂️',
    color: '#f97316',
    title: 'Chunking Strategies',
    desc: 'Compare Fixed-size (3 sizes), Sentence-window, and Hierarchical chunking. See how chunks look and how retrieval changes.',
    tag: 'Core Fix',
  },
  {
    id: 3,
    path: '/lab3',
    icon: '🧬',
    color: '#eab308',
    title: 'Embedding Model Impact',
    desc: 'Ada 002 vs v3-small vs v3-large. Same query, three models — see different chunks retrieved and different scores.',
    tag: 'Core Fix',
  },
  {
    id: 4,
    path: '/lab4',
    icon: '🔀',
    color: '#3b82f6',
    title: 'Hybrid Search',
    desc: 'Vector-only vs BM25-only vs Combined. See what each misses and why combining both gives better recall.',
    tag: 'Advanced',
  },
  {
    id: 5,
    path: '/lab5',
    icon: '🎚️',
    color: '#06b6d4',
    title: 'Hybrid Ratio Tuning',
    desc: 'Move the α slider from 0.0 (pure BM25) to 1.0 (pure vector). Watch results change live. Find the sweet spot.',
    tag: 'Advanced',
  },
  {
    id: 6,
    path: '/lab6',
    icon: '🏆',
    color: '#a855f7',
    title: 'Re-ranking',
    desc: 'Before and after Cohere cross-encoder re-ranking. Watch ranks shift with animated ↑ ↓ indicators.',
    tag: 'Advanced',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen" style={{ background: '#0a0a0f' }}>
      {/* Hero */}
      <div className="max-w-5xl mx-auto px-8 pt-20 pb-12">
        <div className="text-xs font-mono text-white/30 uppercase tracking-widest mb-4">
          RAG Optimization · Interactive Lab Series
        </div>
        <h1 className="text-5xl font-bold text-white mb-4 leading-tight">
          Why does your RAG<br />
          <span style={{ background: 'linear-gradient(to right, #ef4444, #f97316, #eab308, #22c55e)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            give bad answers?
          </span>
        </h1>
        <p className="text-white/50 text-lg max-w-2xl mb-8 leading-relaxed">
          Basic RAG works. Optimized RAG works <em>well</em>. This lab series teaches you the 4 levers that separate them —
          hands-on, visual, and interactive.
        </p>

        {/* Pipeline visual */}
        <div className="flex items-center gap-2 flex-wrap mb-12">
          {['Chunk', 'Embed', 'Index', 'Retrieve', 'Re-rank'].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-full text-xs font-medium border border-white/15 text-white/50">
                {step}
              </div>
              {i < 4 && <span className="text-white/20">→</span>}
            </div>
          ))}
        </div>

        {/* Lab grid */}
        <div className="grid grid-cols-1 gap-4">
          {labs.map(lab => (
            <Link key={lab.id} href={lab.path}>
              <div className="flex items-center gap-6 p-5 rounded-xl border border-white/08 hover:border-white/15 transition-all cursor-pointer group"
                style={{ background: 'rgba(255,255,255,0.02)' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = `${lab.color}40`)}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                  style={{ background: `${lab.color}15` }}>
                  {lab.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-xs text-white/30">Lab {lab.id}</span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium"
                      style={{ background: `${lab.color}15`, color: lab.color }}>
                      {lab.tag}
                    </span>
                  </div>
                  <div className="text-base font-semibold text-white/85 mb-1">{lab.title}</div>
                  <div className="text-sm text-white/40 leading-relaxed">{lab.desc}</div>
                </div>
                <div className="text-white/20 group-hover:text-white/50 transition-colors text-xl">→</div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 p-5 rounded-xl border border-white/08 text-sm text-white/30 text-center">
          Built on NovaCorp HR Policy — a fictional document the LLM has never seen.
          All labs use the same document for continuity. Start at Lab 1 and work forward.
        </div>
      </div>
    </div>
  );
}
