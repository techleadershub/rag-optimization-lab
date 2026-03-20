import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type EmbeddingModel = 'text-embedding-3-small' | 'text-embedding-3-large' | 'text-embedding-ada-002';

export const EMBEDDING_MODELS: { id: EmbeddingModel; label: string; dims: number; description: string }[] = [
  {
    id: 'text-embedding-ada-002',
    label: 'Ada 002',
    dims: 1536,
    description: 'Legacy model (2022). Baseline quality, widely used.',
  },
  {
    id: 'text-embedding-3-small',
    label: 'v3 Small',
    dims: 1536,
    description: 'Latest small model. 5x cheaper than Ada, better quality.',
  },
  {
    id: 'text-embedding-3-large',
    label: 'v3 Large',
    dims: 3072,
    description: 'Highest quality. Best for nuanced semantic tasks.',
  },
];

export async function embedText(text: string, model: EmbeddingModel = 'text-embedding-3-small'): Promise<number[]> {
  const response = await openai.embeddings.create({
    model,
    input: text,
  });
  return response.data[0].embedding;
}

export async function embedBatch(texts: string[], model: EmbeddingModel = 'text-embedding-3-small'): Promise<number[][]> {
  const response = await openai.embeddings.create({
    model,
    input: texts,
  });
  return response.data.map(d => d.embedding);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const normA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const normB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dot / (normA * normB);
}
