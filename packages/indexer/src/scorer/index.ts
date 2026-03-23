import type { ChunkMetadata } from "../store/metadata-store.js";
import type { SearchHit } from "../store/vector-store.js";

export interface ScoredResult {
  id: string;
  combinedScore: number;
  vectorScore: number;
  bm25Score: number;
  metadata: ChunkMetadata;
}

export class HybridScorer {
  /**
   * Determine alpha based on query characteristics.
   * Lower alpha = more weight on BM25 (keyword exactness).
   * Higher alpha = more weight on vector (semantic similarity).
   */
  private determineAlpha(query: string): number {
    // Exact symbol lookups: dots, camelCase, or short identifiers
    if (query.includes(".") || /[a-z][A-Z]/.test(query)) {
      return 0.3; // Favor BM25 for exact symbol matching
    }

    // Short queries (1-2 words) are usually symbol searches
    const words = query.trim().split(/\s+/);
    if (words.length <= 2 && words.every((w) => w.length < 20)) {
      return 0.4;
    }

    // Natural language queries: favor semantic
    if (
      words.length >= 4 ||
      query.includes("how") ||
      query.includes("what") ||
      query.includes("why")
    ) {
      return 0.8;
    }

    // Default: balanced
    return 0.6;
  }

  /**
   * Normalize a score to 0-1 range.
   */
  private normalize(scores: number[]): number[] {
    const max = Math.max(...scores, 1e-10);
    const min = Math.min(...scores, 0);
    const range = max - min || 1;
    return scores.map((s) => (s - min) / range);
  }

  /**
   * Score and rank results combining vector and BM25 scores.
   *
   * Formula: Score = α · VectorScore + (1 - α) · BM25Score
   */
  score(
    vectorResults: SearchHit[],
    bm25Results: ChunkMetadata[],
    query: string,
    overrideAlpha?: number,
  ): ScoredResult[] {
    const alpha = overrideAlpha ?? this.determineAlpha(query);

    // Build maps for O(1) lookup
    const vectorMap = new Map<string, SearchHit>();
    for (const hit of vectorResults) {
      vectorMap.set(hit.id, hit);
    }

    const bm25Map = new Map<string, { meta: ChunkMetadata; rank: number }>();
    for (let i = 0; i < bm25Results.length; i++) {
      const meta = bm25Results[i];
      if (meta) {
        bm25Map.set(meta.id, { meta, rank: i });
      }
    }

    // Collect all unique IDs
    const allIds = new Set<string>([
      ...vectorResults.map((h) => h.id),
      ...bm25Results.map((m) => m.id),
    ]);

    // Calculate scores
    const results: ScoredResult[] = [];

    for (const id of allIds) {
      const vectorHit = vectorMap.get(id);
      const bm25Entry = bm25Map.get(id);

      // Vector score: already 0-1 from Qdrant (cosine similarity)
      const vectorScore = vectorHit?.score ?? 0;

      // BM25 score: rank-based normalization (higher rank = lower score)
      const bm25Score = bm25Entry ? 1 - bm25Entry.rank / Math.max(bm25Results.length, 1) : 0;

      const combinedScore = alpha * vectorScore + (1 - alpha) * bm25Score;

      // Use whichever metadata we have
      const metadata = bm25Entry?.meta ?? this.hitToMetadata(vectorHit!);

      results.push({
        id,
        combinedScore,
        vectorScore,
        bm25Score,
        metadata,
      });
    }

    // Sort by combined score descending
    results.sort((a, b) => b.combinedScore - a.combinedScore);

    return results;
  }

  private hitToMetadata(hit: SearchHit): ChunkMetadata {
    return {
      id: hit.id,
      symbol: hit.payload.symbol,
      kind: hit.payload.kind,
      file: hit.payload.file,
      workspace: hit.payload.workspace,
      startLine: hit.payload.lines[0],
      endLine: hit.payload.lines[1],
      signature: hit.payload.signature,
      docstring: hit.payload.docstring,
      imports: JSON.stringify(hit.payload.imports),
      exports: JSON.stringify(hit.payload.exports),
      contentHash: "",
    };
  }
}
