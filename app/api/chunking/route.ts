import { NextRequest, NextResponse } from 'next/server';
import { NOVACORP_DOCUMENT } from '@/lib/novacorp-document';
import {
  fixedSizeChunk,
  sentenceWindowChunk,
  hierarchicalChunk,
  getChunkStats,
  Chunk,
} from '@/lib/chunkers';
import { embedText, embedBatch, cosineSimilarity } from '@/lib/embeddings';

// Cache embeddings per strategy
const cache: Record<string, { chunks: Chunk[]; embeddings: number[][] }> = {};

async function getStrategyData(strategy: string) {
  if (cache[strategy]) return cache[strategy];

  let chunks: Chunk[];
  switch (strategy) {
    case 'fixed-200':
      chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 200, 20);
      break;
    case 'fixed-500':
      chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 500, 50);
      break;
    case 'fixed-1000':
      chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 1000, 0);
      break;
    case 'sentence-window':
      chunks = sentenceWindowChunk(NOVACORP_DOCUMENT, 3);
      break;
    case 'hierarchical':
      chunks = hierarchicalChunk(NOVACORP_DOCUMENT);
      break;
    default:
      chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 500, 50);
  }

  const texts = chunks.map(c => c.text);
  const embeddings = await embedBatch(texts, 'text-embedding-3-small');
  cache[strategy] = { chunks, embeddings };
  return cache[strategy];
}

export async function POST(req: NextRequest) {
  const { strategy, query, previewOnly } = await req.json();

  const { chunks, embeddings } = await getStrategyData(strategy);

  if (previewOnly) {
    return NextResponse.json({
      chunks: chunks.slice(0, 20).map(c => ({
        id: c.id,
        text: c.text,
        length: c.text.length,
        metadata: c.metadata,
      })),
      stats: getChunkStats(chunks),
    });
  }

  const queryEmbedding = await embedText(query, 'text-embedding-3-small');

  const results = chunks
    .map((c, i) => ({
      id: c.id,
      text: c.text,
      score: cosineSimilarity(queryEmbedding, embeddings[i]),
      metadata: c.metadata,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return NextResponse.json({ results, stats: getChunkStats(chunks) });
}
