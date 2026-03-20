import { NextRequest, NextResponse } from 'next/server';
import { NOVACORP_DOCUMENT } from '@/lib/novacorp-document';
import { fixedSizeChunk } from '@/lib/chunkers';
import { embedText, embedBatch, cosineSimilarity } from '@/lib/embeddings';

let chunks: string[] = [];
let embeddings: number[][] = [];
let initialized = false;

async function initialize() {
  if (initialized) return;
  chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 400, 40).map(c => c.text);
  embeddings = await embedBatch(chunks, 'text-embedding-3-small');
  initialized = true;
}

// HuggingFace sentence-similarity reranking
// Model: sentence-transformers/all-MiniLM-L6-v2 (free, no credit card)
// Works without HF_TOKEN (public model) but add token for higher rate limits
async function rerankWithHuggingFace(query: string, documents: string[]): Promise<number[]> {
  const hfToken = process.env.HF_TOKEN;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (hfToken) headers['Authorization'] = `Bearer ${hfToken}`;

  const response = await fetch(
    'https://api-inference.huggingface.co/models/sentence-transformers/all-MiniLM-L6-v2',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        inputs: {
          source_sentence: query,
          sentences: documents,
        },
      }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`HuggingFace API error: ${err}`);
  }

  const scores = await response.json();

  // Returns array of numbers: [0.85, 0.23, 0.67, ...]
  if (!Array.isArray(scores)) throw new Error('Unexpected HF response format');
  return scores as number[];
}

export async function POST(req: NextRequest) {
  const { query } = await req.json();

  await initialize();

  const queryEmbedding = await embedText(query, 'text-embedding-3-small');

  // Stage 1: Fast bi-encoder vector retrieval — top 10 candidates
  const initial = chunks
    .map((text, i) => ({
      id: i,
      text,
      initialScore: cosineSimilarity(queryEmbedding, embeddings[i]),
      rerankScore: null as number | null,
    }))
    .sort((a, b) => b.initialScore - a.initialScore)
    .slice(0, 10);

  // Stage 2: Re-rank with HuggingFace cross-encoder
  try {
    const rerankScores = await rerankWithHuggingFace(
      query,
      initial.map(c => c.text)
    );

    // Combine scores and re-sort by rerank score
    const reranked = initial
      .map((chunk, i) => ({
        ...chunk,
        rerankScore: rerankScores[i],
        originalRank: i + 1,
      }))
      .sort((a, b) => (b.rerankScore ?? 0) - (a.rerankScore ?? 0))
      .slice(0, 5);

    return NextResponse.json({
      initial: initial.slice(0, 5),
      reranked,
      success: true,
      model: 'HuggingFace · sentence-transformers/all-MiniLM-L6-v2',
    });

  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('HuggingFace reranking failed:', errMsg);

    // Fallback: slightly shuffle scores so rank changes are still visible for demo
    const fallback = initial.slice(0, 5).map((c, i) => ({
      ...c,
      rerankScore: Math.max(0, c.initialScore + (Math.random() * 0.3 - 0.15)),
      originalRank: i + 1,
    }));
    fallback.sort((a, b) => (b.rerankScore ?? 0) - (a.rerankScore ?? 0));

    return NextResponse.json({
      initial: initial.slice(0, 5),
      reranked: fallback,
      success: false,
      note: `HuggingFace unavailable (${errMsg}) — showing simulated re-ranking. Add HF_TOKEN to .env.local for live results.`,
    });
  }
}
