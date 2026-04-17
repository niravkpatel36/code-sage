import { EmbeddingRecord, RetrievedChunk } from "../types";

// Simple in-memory vector store. This is process-local and non-persistent
// but keeps the interface clean so we can swap in SQLite or Pinecone later.
class MemoryVectorStore {
  private records: EmbeddingRecord[] = [];

  upsertMany(records: EmbeddingRecord[]) {
    this.records.push(...records);
  }

  getByRepo(repoId: string): EmbeddingRecord[] {
    return this.records.filter((r) => r.repoId === repoId);
  }

  similaritySearch(
    repoId: string,
    queryEmbedding: number[],
    topK = 8,
  ): RetrievedChunk[] {
    const candidates = this.getByRepo(repoId);
    if (!candidates.length) return [];

    const normalize = (v: number[]) => {
      const norm = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
      return norm === 0 ? v : v.map((x) => x / norm);
    };

    const q = normalize(queryEmbedding);

    const scored = candidates.map((c) => {
      const v = normalize(c.embedding);
      const score = v.reduce((sum, x, i) => sum + x * q[i], 0);
      return { ...c, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map((record) => {
        const { embedding, ...rest } = record;
        void embedding;
        return rest;
      });
  }
}

export const memoryVectorStore = new MemoryVectorStore();

