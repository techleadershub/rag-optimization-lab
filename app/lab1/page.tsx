'use client';
import { useState } from 'react';
import LabLayout from '@/components/LabLayout';
import { NOVACORP_QUESTIONS } from '@/lib/novacorp-document';

const ACTUAL_ANSWERS: Record<string, string> = {
  "How many wellness days do I get at NovaCorp?": "7.5 Wellness Days per quarter. Non-transferable, resets each quarter, unused days are forfeited.",
  "How do I apply for paternity leave?": "Submit Form W-77B to culture@novacorp.internal at least 2 weeks before the expected date. You need 6+ months of service and must attach supporting documentation.",
  "What is the gym reimbursement limit?": "$600 per year for gym memberships, fitness classes, yoga, or other wellness activities. Submit via HRConnect portal with receipts within 30 days.",
  "How does the salary review work?": "Annual review in March. High performers get 12-18%, mid-range 6-10%. Must have 12 months of service. Decided by a committee of CEO, CFO, and HR Director.",
  "What is the hybrid work model at NovaCorp?": "3-2 hybrid: Tuesday, Wednesday, Thursday in-office. Monday and Friday are remote by default.",
  "How many days of annual leave am I entitled to?": "21 days per calendar year, accruing at 1.75 days/month. Up to 10 unused days can be carried forward.",
  "What happens if I get a Needs Improvement rating twice?": "You'll be placed on a 90-day Performance Improvement Plan (PIP) with specific measurable targets, co-signed by you, your manager, and the HR Business Partner.",
};

export default function Lab1() {
  const [question, setQuestion] = useState('');
  const [llmAnswer, setLlmAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [chunks, setChunks] = useState<{ id: number; text: string; score: number }[]>([]);
  const [selectedQ, setSelectedQ] = useState('');

  async function ask(q: string) {
    setQuestion(q);
    setSelectedQ(q);
    setLlmAnswer('');
    setChunks([]);
    setLoading(true);

    try {
      const res = await fetch('/api/basic-rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let full = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        full += text;

        if (full.includes('__CHUNKS__')) {
          const [answer, meta] = full.split('__CHUNKS__');
          setLlmAnswer(answer.trim());
          try { setChunks(JSON.parse(meta)); } catch {}
        } else {
          setLlmAnswer(full);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  const actualAnswer = ACTUAL_ANSWERS[selectedQ];

  return (
    <LabLayout>
      <div className="p-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs font-mono px-2 py-1 rounded" style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171' }}>LAB 1</span>
            <span className="text-xs text-white/30">RAG Optimization Series</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Basic RAG & Why It Fails</h1>
          <p className="text-white/50 text-sm max-w-2xl">
            This is RAG with poor defaults — large chunks (1000 chars), no overlap, basic embedding. Watch how the quality suffers. We'll fix each of these in subsequent labs.
          </p>
        </div>

        {/* Config badge */}
        <div className="flex gap-3 mb-6 flex-wrap">
          {[
            { label: 'Chunk Size', value: '1000 chars', bad: true },
            { label: 'Overlap', value: 'None', bad: true },
            { label: 'Model', value: 'text-embedding-3-small', bad: false },
            { label: 'Top-K', value: '2 chunks', bad: true },
          ].map(b => (
            <div key={b.label} className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-2"
              style={{ background: b.bad ? 'rgba(239,68,68,0.1)' : 'rgba(255,255,255,0.05)', border: `1px solid ${b.bad ? 'rgba(239,68,68,0.3)' : 'rgba(255,255,255,0.1)'}` }}>
              <span className="text-white/40">{b.label}:</span>
              <span className={b.bad ? 'text-red-400' : 'text-white/70'}>{b.value}</span>
              {b.bad && <span className="text-red-500">⚠</span>}
            </div>
          ))}
        </div>

        {/* Question chips */}
        <div className="mb-6">
          <div className="text-xs text-white/40 mb-3 uppercase tracking-widest">Try these questions:</div>
          <div className="flex flex-wrap gap-2">
            {NOVACORP_QUESTIONS.map(q => (
              <button
                key={q}
                onClick={() => ask(q)}
                disabled={loading}
                className={`px-3 py-1.5 rounded-full text-xs border transition-all cursor-pointer ${
                  selectedQ === q
                    ? 'border-red-500/60 bg-red-500/15 text-red-300'
                    : 'border-white/15 text-white/50 hover:border-white/30 hover:text-white/70'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Custom input */}
        <div className="flex gap-3 mb-8">
          <input
            type="text"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && question.trim() && ask(question)}
            placeholder="Or type your own question..."
            className="flex-1 bg-white/05 border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-red-500/50"
          />
          <button
            onClick={() => question.trim() && ask(question)}
            disabled={loading || !question.trim()}
            className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all"
            style={{ background: 'rgba(239,68,68,0.8)', color: 'white' }}
          >
            {loading ? 'Thinking...' : 'Ask'}
          </button>
        </div>

        {/* Results */}
        {(llmAnswer || loading) && (
          <div className="grid grid-cols-2 gap-6 mb-6">
            {/* LLM Answer */}
            <div className="lab-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-xs font-medium text-white/60 uppercase tracking-widest">Basic RAG Response</span>
                <span className="ml-auto text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171' }}>gpt-4o-mini</span>
              </div>
              {loading && !llmAnswer ? (
                <div className="flex items-center gap-2 text-white/30 text-sm">
                  <div className="w-4 h-4 border-2 border-white/20 border-t-red-500 rounded-full animate-spin" />
                  Retrieving & generating...
                </div>
              ) : (
                <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">{llmAnswer}</p>
              )}
            </div>

            {/* Actual answer */}
            <div className="lab-card p-5" style={{ borderColor: 'rgba(34,197,94,0.3)', background: 'rgba(34,197,94,0.05)' }}>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-xs font-medium text-white/60 uppercase tracking-widest">Actual Policy Answer</span>
                <span className="ml-auto text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80' }}>Ground Truth</span>
              </div>
              {actualAnswer ? (
                <p className="text-green-200 text-sm leading-relaxed">{actualAnswer}</p>
              ) : (
                <p className="text-white/25 text-sm italic">Ask one of the suggested questions to see the ground truth answer.</p>
              )}
            </div>
          </div>
        )}

        {/* Retrieved Chunks */}
        {chunks.length > 0 && (
          <div className="lab-card p-5">
            <div className="text-xs font-medium text-white/40 uppercase tracking-widest mb-4">
              Retrieved Chunks (Top {chunks.length}) — Notice how large chunks contain too much noise
            </div>
            <div className="grid grid-cols-2 gap-3">
              {chunks.map((c, i) => (
                <div key={c.id} className="rounded-lg p-3 text-xs" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <div className="flex justify-between mb-2">
                    <span className="text-red-400 font-mono">Chunk #{c.id} · Rank {i + 1}</span>
                    <span className="text-red-400 font-mono font-bold">{(c.score * 100).toFixed(1)}%</span>
                  </div>
                  <p className="text-white/60 leading-relaxed line-clamp-6">{c.text}</p>
                  <div className="mt-2 text-white/25">{c.text.length} chars</div>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 rounded-lg text-xs" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <span className="text-red-400 font-medium">⚠ The Problem: </span>
              <span className="text-white/50">Large chunks with no overlap mean the model either gets too much irrelevant text or misses context that spans chunk boundaries. Fix this in Lab 2 →</span>
            </div>
          </div>
        )}
      </div>
    </LabLayout>
  );
}
