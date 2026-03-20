import { NextRequest, NextResponse } from 'next/server';
import { NOVACORP_DOCUMENT } from '@/lib/novacorp-document';
import { fixedSizeChunk } from '@/lib/chunkers';
import { embedText, embedBatch, cosineSimilarity } from '@/lib/embeddings';
import { BM25 } from '@/lib/bm25';

let chunks: string[] = [];
let vectorEmbeddings: number[][] = [];
let bm25: BM25 | null = null;
let initialized = false;

async function initialize() {
  if (initialized) return;
  chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 400, 40).map(c => c.text);
  vectorEmbeddings = await embedBatch(chunks, 'text-embedding-3-small');
  bm25 = new BM25(chunks);
  initialized = true;
}

export async function POST(req: NextRequest) {
  const { query, alpha = 0.5, topK = 5 } = await req.json();
  // alpha: 0.0 = pure BM25, 1.0 = pure vector

  await initialize();

  const queryEmbedding = await embedText(query, 'text-embedding-3-small');

  // Vector scores (normalized 0-1)
  const vectorScores = chunks.map((_, i) => cosineSimilarity(queryEmbedding, vectorEmbeddings[i]));
  const maxVec = Math.max(...vectorScores);
  const minVec = Math.min(...vectorScores);
  const normVector = vectorScores.map(s => (s - minVec) / (maxVec - minVec + 1e-9));

  // BM25 scores (normalized 0-1)
  const bm25Results = bm25!.search(query, chunks, chunks.length);
  const bm25ScoreMap: Record<number, number> = {};
  for (const r of bm25Results) bm25ScoreMap[r.index] = r.score;
  const bm25Scores = chunks.map((_, i) => bm25ScoreMap[i] || 0);
  const maxBM25 = Math.max(...bm25Scores);
  const normBM25 = bm25Scores.map(s => s / (maxBM25 + 1e-9));

  // Hybrid scores
  const hybridScores = chunks.map((text, i) => ({
    id: i,
    text,
    vectorScore: normVector[i],
    bm25Score: normBM25[i],
    hybridScore: alpha * normVector[i] + (1 - alpha) * normBM25[i],
  }));

  const vectorOnly = [...hybridScores].sort((a, b) => b.vectorScore - a.vectorScore).slice(0, topK);
  const bm25Only = [...hybridScores].sort((a, b) => b.bm25Score - a.bm25Score).slice(0, topK);
  const hybrid = [...hybridScores].sort((a, b) => b.hybridScore - a.hybridScore).slice(0, topK);

  return NextResponse.json({ vectorOnly, bm25Only, hybrid, alpha });
}
