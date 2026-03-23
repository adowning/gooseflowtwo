import { type FSWatcher, watch } from "node:fs";
import { stat } from "node:fs/promises";
import { join, relative } from "node:path";

export interface WatcherOptions {
  rootDir: string;
  onChange: (file: string) => Promise<void>;
  onDelete: (file: string) => Promise<void>;
  debounceMs?: number;
  includeExtensions?: string[];
}

const DEFAULT_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".vue"];

export class FileWatcher {
  private rootDir: string;
  private onChange: (file: string) => Promise<void>;
  private onDelete: (file: string) => Promise<void>;
  private debounceMs: number;
  private extensions: Set<string>;
  private watchers: FSWatcher[] = [];
  private pending: Map<string, NodeJS.Timeout> = new Map();
  private running = false;

  constructor(options: WatcherOptions) {
    this.rootDir = options.rootDir;
    this.onChange = options.onChange;
    this.onDelete = options.onDelete;
    this.debounceMs = options.debounceMs ?? 500;
    this.extensions = new Set(options.includeExtensions ?? DEFAULT_EXTENSIONS);
  }

  start(): void {
    if (this.running) return;
    this.running = true;

    // Watch top-level workspace directories
    const dirs = ["packages", "apps"];
    for (const dir of dirs) {
      const fullPath = join(this.rootDir, dir);
      try {
        this.watchRecursive(fullPath);
      } catch {
        // Directory might not exist
      }
    }

    console.log(`[indexer] Watching for changes in ${dirs.join(", ")}`);
  }

  private watchRecursive(dir: string): void {
    try {
      const watcher = watch(dir, { recursive: true }, (_event, filename) => {
        if (!filename || typeof filename !== "string") return;

        const ext = filename.slice(filename.lastIndexOf("."));
        if (!this.extensions.has(ext)) return;

        // Ignore node_modules, dist, .turbo
        if (
          filename.includes("node_modules") ||
          filename.includes("/dist/") ||
          filename.includes("/.turbo/")
        ) {
          return;
        }

        const fullPath = join(dir, filename);
        this.scheduleHandler(fullPath);
      });

      this.watchers.push(watcher);
    } catch {
      // fs.watch can fail on some systems
    }
  }

  private scheduleHandler(filePath: string): void {
    // Debounce: clear existing timer for this file
    const existing = this.pending.get(filePath);
    if (existing) clearTimeout(existing);

    this.pending.set(
      filePath,
      setTimeout(async () => {
        this.pending.delete(filePath);

        try {
          const exists = await stat(filePath)
            .then(() => true)
            .catch(() => false);

          if (exists) {
            await this.onChange(relative(this.rootDir, filePath));
          } else {
            await this.onDelete(relative(this.rootDir, filePath));
          }
        } catch (err) {
          console.error(`[indexer] Error handling change for ${filePath}:`, err);
        }
      }, this.debounceMs),
    );
  }

  stop(): void {
    this.running = false;
    for (const watcher of this.watchers) {
      watcher.close();
    }
    this.watchers = [];
    for (const timer of this.pending.values()) {
      clearTimeout(timer);
    }
    this.pending.clear();
    console.log("[indexer] File watcher stopped");
  }
}
