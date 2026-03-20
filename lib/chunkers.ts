export interface Chunk {
  id: number;
  text: string;
  startChar: number;
  endChar: number;
  metadata?: Record<string, unknown>;
}

// Strategy 1: Fixed-size chunking
export function fixedSizeChunk(text: string, chunkSize: number, overlap: number): Chunk[] {
  const chunks: Chunk[] = [];
  let start = 0;
  let id = 0;

  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push({
      id: id++,
      text: text.slice(start, end),
      startChar: start,
      endChar: end,
    });
    if (end === text.length) break;
    start += chunkSize - overlap;
  }

  return chunks;
}

// Strategy 2: Sentence-window chunking
export function sentenceWindowChunk(text: string, windowSize: number = 3): Chunk[] {
  // Split into sentences
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 20);

  const chunks: Chunk[] = [];
  let charOffset = 0;

  for (let i = 0; i < sentences.length; i++) {
    const windowStart = Math.max(0, i - Math.floor(windowSize / 2));
    const windowEnd = Math.min(sentences.length, i + Math.ceil(windowSize / 2));
    const windowSentences = sentences.slice(windowStart, windowEnd);
    const chunkText = windowSentences.join(' ');
    const coreText = sentences[i];
    const coreStart = text.indexOf(coreText, charOffset > 50 ? charOffset - 50 : 0);

    chunks.push({
      id: i,
      text: chunkText,
      startChar: coreStart,
      endChar: coreStart + coreText.length,
      metadata: {
        coreSentence: coreText,
        windowSize,
        position: i,
      },
    });

    if (coreStart >= 0) charOffset = coreStart + coreText.length;
  }

  return chunks;
}

// Strategy 3: Hierarchical chunking (parent + child)
export interface HierarchicalChunk extends Chunk {
  level: 'parent' | 'child';
  parentId?: number;
  children?: number[];
}

export function hierarchicalChunk(text: string): HierarchicalChunk[] {
  const chunks: HierarchicalChunk[] = [];
  let id = 0;

  // Split into sections by SECTION headers (parent chunks)
  const sections = text.split(/(?=^SECTION \d+:)/m).filter(s => s.trim().length > 0);

  for (const section of sections) {
    const sectionStart = text.indexOf(section.trim());
    const parentId = id++;
    const childIds: number[] = [];

    // Parent chunk = full section
    chunks.push({
      id: parentId,
      text: section.trim(),
      startChar: sectionStart,
      endChar: sectionStart + section.length,
      level: 'parent',
      children: childIds,
    });

    // Child chunks = individual subsections (1.1, 1.2 etc.)
    const subSections = section.split(/(?=^\d+\.\d+\s)/m).filter(s => s.trim().length > 50);

    for (const sub of subSections) {
      if (sub.trim().startsWith('SECTION')) continue;
      const subStart = text.indexOf(sub.trim(), sectionStart);
      const childId = id++;
      childIds.push(childId);

      chunks.push({
        id: childId,
        text: sub.trim(),
        startChar: subStart,
        endChar: subStart + sub.length,
        level: 'child',
        parentId,
      });
    }
  }

  return chunks;
}

export function getChunkStats(chunks: Chunk[]) {
  const lengths = chunks.map(c => c.text.length);
  return {
    count: chunks.length,
    avgLength: Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length),
    minLength: Math.min(...lengths),
    maxLength: Math.max(...lengths),
  };
}
