import { cosineSimilarity } from './embeddings';

export interface VectorEntry {
  id: number;
  text: string;
  embedding: number[];
  metadata?: Record<string, unknown>;
}

export interface SearchResult {
  id: number;
  text: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export class VectorStore {
  private entries: VectorEntry[] = [];

  add(entry: VectorEntry) {
    this.entries.push(entry);
  }

  addBatch(entries: VectorEntry[]) {
    this.entries.push(...entries);
  }

  search(queryEmbedding: number[], topK: number = 5): SearchResult[] {
    return this.entries
      .map(entry => ({
        id: entry.id,
        text: entry.text,
        score: cosineSimilarity(queryEmbedding, entry.embedding),
        metadata: entry.metadata,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  clear() {
    this.entries = [];
  }

  get size() {
    return this.entries.length;
  }

  getAll(): VectorEntry[] {
    return this.entries;
  }
}

// Module-level stores per strategy/model — persists across API calls in dev
export const vectorStores: Record<string, VectorStore> = {};

export function getOrCreateStore(key: string): VectorStore {
  if (!vectorStores[key]) {
    vectorStores[key] = new VectorStore();
  }
  return vectorStores[key];
}
