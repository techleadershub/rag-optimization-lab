import { NextRequest } from 'next/server';
import OpenAI from 'openai';
import { NOVACORP_DOCUMENT } from '@/lib/novacorp-document';
import { fixedSizeChunk } from '@/lib/chunkers';
import { embedText, embedBatch, cosineSimilarity } from '@/lib/embeddings';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// In-memory store for basic RAG (poor defaults: large chunks, no overlap)
let basicChunks: string[] = [];
let basicEmbeddings: number[][] = [];
let initialized = false;

async function initialize() {
  if (initialized) return;
  const chunks = fixedSizeChunk(NOVACORP_DOCUMENT, 1000, 0); // poor: large, no overlap
  basicChunks = chunks.map(c => c.text);
  basicEmbeddings = await embedBatch(basicChunks, 'text-embedding-3-small');
  initialized = true;
}

export async function POST(req: NextRequest) {
  const { question } = await req.json();

  await initialize();

  const queryEmbedding = await embedText(question, 'text-embedding-3-small');

  const scored = basicChunks.map((text, i) => ({
    text,
    score: cosineSimilarity(queryEmbedding, basicEmbeddings[i]),
  })).sort((a, b) => b.score - a.score).slice(0, 2);

  const context = scored.map((c, i) => `[Chunk ${i + 1}]:\n${c.text}`).join('\n\n');

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        stream: true,
        messages: [
          {
            role: 'system',
            content: `You are NovaCorp's HR assistant. Answer using only the context provided. If the context doesn't fully answer, say what you can from context and note what's missing.\n\nContext:\n${context}`,
          },
          { role: 'user', content: question },
        ],
      });

      for await (const chunk of completion) {
        const text = chunk.choices[0]?.delta?.content || '';
        if (text) controller.enqueue(encoder.encode(text));
      }

      // Send retrieved chunks as metadata at end
      controller.enqueue(
        encoder.encode(
          `\n\n__CHUNKS__${JSON.stringify(scored.map((c, i) => ({ id: i, text: c.text, score: c.score })))}`
        )
      );
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
