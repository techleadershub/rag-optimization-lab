import { NextRequest, NextResponse } from 'next/server';
import { NOVACORP_DOCUMENT } from '@/lib/novacorp-document';
import { fixedSizeChunk } from '@/lib/chunkers';
import { embedText, embedBatch, cosineSimilarity, EmbeddingModel } from '@/lib/embeddings';

const modelCache: Record<string, number[][]> = {};
let chunks: string[] = [];

async function getModelEmbeddings(model: EmbeddingModel): Promise<number[][]> {
  if (modelCache[model]) return modelCache[model];

  if (chunks.length === 0) {
    chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 400, 40).map(c => c.text);
  }

  const embeddings = await embedBatch(chunks, model);
  modelCache[model] = embeddings;
  return embeddings;
}

export async function POST(req: NextRequest) {
  const { query, models }: { query: string; models: EmbeddingModel[] } = await req.json();

  if (chunks.length === 0) {
    chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 400, 40).map(c => c.text);
  }

  const results: Record<string, { id: number; text: string; score: number }[]> = {};

  await Promise.all(
    models.map(async (model) => {
      const [corpusEmbeddings, queryEmbedding] = await Promise.all([
        getModelEmbeddings(model),
        embedText(query, model),
      ]);

      results[model] = chunks
        .map((text, i) => ({
          id: i,
          text,
          score: cosineSimilarity(queryEmbedding, corpusEmbeddings[i]),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    })
  );

  return NextResponse.json({ results, chunkCount: chunks.length });
}
