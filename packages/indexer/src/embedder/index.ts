export interface EmbedderOptions {
  apiKey: string;
  model?: string;
  baseUrl?: string;
  batchSize?: number;
  maxRetries?: number;
  retryDelayMs?: number;
}

const DEFAULT_MODEL = "nvidia/nv-embedcode-7b-v1";
const DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1";
const MAX_INPUT_CHARS = 3000;

export class Embedder {
  private apiKey: string;
  private model: string;
  private baseUrl: string;
  private batchSize: number;
  private maxRetries: number;
  private retryDelayMs: number;
  readonly dimensions = 4096;

  constructor(options: EmbedderOptions) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? DEFAULT_MODEL;
    this.baseUrl = options.baseUrl ?? DEFAULT_BASE_URL;
    this.batchSize = options.batchSize ?? 16;
    this.maxRetries = options.maxRetries ?? 3;
    this.retryDelayMs = options.retryDelayMs ?? 1000;
  }

  async embedPassage(text: string): Promise<number[]> {
    const results = await this.embedBatch([text], "passage");
    const first = results[0];
    if (!first) throw new Error("No embedding returned");
    return first;
  }

  async embedQuery(text: string): Promise<number[]> {
    const results = await this.embedBatch([text], "query");
    const first = results[0];
    if (!first) throw new Error("No embedding returned");
    return first;
  }

  async embedPassages(texts: string[]): Promise<number[][]> {
    return this.embedBatch(texts, "passage");
  }

  async embedQueries(texts: string[]): Promise<number[][]> {
    return this.embedBatch(texts, "query");
  }

  private async embedBatch(texts: string[], inputType: "passage" | "query"): Promise<number[][]> {
    const results: number[][] = [];

    for (let i = 0; i < texts.length; i += this.batchSize) {
      const batch = texts.slice(i, i + this.batchSize);
      const embeddings = await this.embedSingleBatch(batch, inputType);
      results.push(...embeddings);

      // Rate limit: pause between batches
      if (i + this.batchSize < texts.length) {
        await this.sleep(200);
      }
    }

    return results;
  }

  private async embedSingleBatch(
    texts: string[],
    inputType: "passage" | "query",
  ): Promise<number[][]> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        const results: number[][] = [];

        for (const rawText of texts) {
          const text =
            rawText.length > MAX_INPUT_CHARS ? rawText.slice(0, MAX_INPUT_CHARS) : rawText;
          const res = await fetch(`${this.baseUrl}/embeddings`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${this.apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: this.model,
              input: text,
              input_type: inputType,
            }),
          });

          if (res.status === 429) {
            const retryAfter = parseInt(res.headers.get("retry-after") ?? "1", 10) * 1000;
            await this.sleep(Math.max(retryAfter, this.retryDelayMs * (attempt + 1)));
            throw new Error("Rate limited");
          }

          if (res.status >= 500) {
            console.warn(`[embedder] 500 error for text (${text.length} chars), using zero vector`);
            results.push(Array.from({ length: this.dimensions }, () => 0));
            continue;
          }

          if (!res.ok) {
            const body = await res.text();
            throw new Error(`API error ${res.status}: ${body}`);
          }

          const data = (await res.json()) as {
            data: Array<{ embedding: number[] }>;
          };
          const embedding = data.data[0]?.embedding;
          if (!embedding) throw new Error("No embedding in response");
          results.push(embedding);
        }

        return results;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < this.maxRetries - 1) {
          await this.sleep(this.retryDelayMs * (attempt + 1));
        }
      }
    }

    throw lastError ?? new Error("Embedding failed");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
