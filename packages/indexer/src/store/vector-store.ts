import { createHash } from "node:crypto";

export interface VectorStoreOptions {
  url?: string;
  collectionName?: string;
  vectorSize?: number;
}

export interface QdrantPayload {
  symbol: string;
  kind: string;
  file: string;
  workspace: string;
  lines: [number, number];
  signature: string;
  docstring?: string;
  imports: string[];
  exports: string[];
  content: string;
}

export interface SearchHit {
  id: string;
  score: number;
  payload: QdrantPayload;
}

interface QdrantSearchResult {
  id: string | number;
  score: number;
  payload: Record<string, unknown>;
}

export class VectorStore {
  private url: string;
  private collectionName: string;
  private vectorSize: number;
  private idMap: Map<string, string> = new Map();

  constructor(options: VectorStoreOptions = {}) {
    this.url = options.url ?? "http://localhost:6333";
    this.collectionName = options.collectionName ?? "code_chunks";
    this.vectorSize = options.vectorSize ?? 4096;
  }

  private toUuid(id: string): string {
    const cached = this.idMap.get(id);
    if (cached) return cached;

    const hash = createHash("sha1").update(id).digest("hex");
    const variant = ((parseInt(hash.slice(16, 17), 16) & 0x3) | 0x8).toString(16);
    const uuid = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(12, 15)}-${variant}${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
    this.idMap.set(id, uuid);
    return uuid;
  }

  private fromUuid(uuid: string): string {
    for (const [id, u] of this.idMap) {
      if (u === uuid) return id;
    }
    return uuid;
  }

  async initialize(): Promise<void> {
    const res = await fetch(`${this.url}/collections/${this.collectionName}`);
    if (res.ok) return;

    const createRes = await fetch(`${this.url}/collections/${this.collectionName}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vectors: {
          size: this.vectorSize,
          distance: "Cosine",
        },
      }),
    });

    if (!createRes.ok) {
      const body = await createRes.text();
      throw new Error(`Failed to create collection: ${body}`);
    }
  }

  async deleteCollection(): Promise<void> {
    await fetch(`${this.url}/collections/${this.collectionName}`, {
      method: "DELETE",
    });
    this.idMap.clear();
  }

  async upsert(
    chunks: Array<{ id: string; embedding: number[]; payload: QdrantPayload }>,
  ): Promise<void> {
    if (chunks.length === 0) return;

    const res = await fetch(`${this.url}/collections/${this.collectionName}/points?wait=true`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        points: chunks.map((c) => ({
          id: this.toUuid(c.id),
          vector: c.embedding,
          payload: { ...c.payload, _originalId: c.id },
        })),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Upsert failed: ${body}`);
    }
  }

  async search(
    vector: number[],
    limit = 10,
    filter?: Record<string, unknown>,
  ): Promise<SearchHit[]> {
    const body: Record<string, unknown> = {
      vector,
      limit,
      with_payload: true,
    };

    if (filter && Object.keys(filter).length > 0) {
      body.filter = {
        must: Object.entries(filter).map(([key, value]) => ({
          key,
          match: { value },
        })),
      };
    }

    const res = await fetch(`${this.url}/collections/${this.collectionName}/points/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Search failed: ${body}`);
    }

    const data = (await res.json()) as { result: QdrantSearchResult[] };
    return (data.result ?? []).map((hit) => {
      const payload = hit.payload as unknown as QdrantPayload & {
        _originalId?: string;
      };
      return {
        id: payload._originalId ?? this.fromUuid(String(hit.id)),
        score: hit.score,
        payload: payload as QdrantPayload,
      };
    });
  }

  async delete(ids: string[]): Promise<void> {
    if (ids.length === 0) return;

    await fetch(`${this.url}/collections/${this.collectionName}/points/delete?wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: ids.map((id) => this.toUuid(id)) }),
    });
  }

  async deleteByFile(file: string): Promise<void> {
    await fetch(`${this.url}/collections/${this.collectionName}/points/delete?wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filter: {
          must: [{ key: "file", match: { value: file } }],
        },
      }),
    });
  }

  async info(): Promise<{ pointsCount: number; vectorsCount: number }> {
    const res = await fetch(`${this.url}/collections/${this.collectionName}`);
    if (!res.ok) return { pointsCount: 0, vectorsCount: 0 };

    const data = (await res.json()) as {
      result: {
        points_count: number;
        vectors_count: number;
      };
    };

    return {
      pointsCount: data.result.points_count,
      vectorsCount: data.result.vectors_count,
    };
  }
}
