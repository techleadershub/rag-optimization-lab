// Pure JS BM25 implementation — no external dependencies
export interface BM25Result {
  index: number;
  score: number;
  text: string;
}

export class BM25 {
  private k1 = 1.5;
  private b = 0.75;
  private corpus: string[][];
  private idf: Map<string, number> = new Map();
  private avgDocLength: number = 0;

  constructor(documents: string[]) {
    this.corpus = documents.map(doc => this.tokenize(doc));
    this.avgDocLength = this.corpus.reduce((sum, doc) => sum + doc.length, 0) / this.corpus.length;
    this.computeIDF(documents.length);
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(t => t.length > 1);
  }

  private computeIDF(N: number) {
    const df: Map<string, number> = new Map();
    for (const doc of this.corpus) {
      const seen = new Set(doc);
      for (const term of seen) {
        df.set(term, (df.get(term) || 0) + 1);
      }
    }
    for (const [term, freq] of df) {
      this.idf.set(term, Math.log((N - freq + 0.5) / (freq + 0.5) + 1));
    }
  }

  search(query: string, documents: string[], topK: number = 5): BM25Result[] {
    const queryTerms = this.tokenize(query);
    const scores: BM25Result[] = [];

    for (let i = 0; i < this.corpus.length; i++) {
      const doc = this.corpus[i];
      const docLength = doc.length;
      let score = 0;

      const termFreq: Map<string, number> = new Map();
      for (const term of doc) {
        termFreq.set(term, (termFreq.get(term) || 0) + 1);
      }

      for (const term of queryTerms) {
        const tf = termFreq.get(term) || 0;
        const idf = this.idf.get(term) || 0;
        const numerator = tf * (this.k1 + 1);
        const denominator = tf + this.k1 * (1 - this.b + this.b * (docLength / this.avgDocLength));
        score += idf * (numerator / denominator);
      }

      scores.push({ index: i, score, text: documents[i] });
    }

    return scores.sort((a, b) => b.score - a.score).slice(0, topK);
  }
}
