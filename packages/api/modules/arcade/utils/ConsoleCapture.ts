import fs from "fs";
import path from "path";

/**
 * Captures console output to a file for debugging.
 * Uses a circular buffer approach to keep only recent logs.
 * Uses async file operations to avoid blocking the event loop.
 */
export class ConsoleCapture {
  private static instance: ConsoleCapture;
  private originalConsole: {
    log: typeof console.log;
    error: typeof console.error;
    warn: typeof console.warn;
    info: typeof console.info;
  } | null = null;
  private isCapturing: boolean = false;
  private logFilePath: string;
  private maxLines: number;
  private lineCount: number = 0;
  private writeQueue: string[] = [];
  private isWriting: boolean = false;

  private constructor(maxLines: number = 1000) {
    this.maxLines = maxLines;
    this.logFilePath = path.resolve(process.cwd(), "logs", "server-console.log");

    // Initialize async
    this.initializeAsync().catch((err: Error) => {
      console.error("[ConsoleCapture] Failed to initialize:", err);
    });
  }

  private async initializeAsync(): Promise<void> {
    const logsDir = path.dirname(this.logFilePath);

    try {
      await fs.promises.access(logsDir);
    } catch {
      await fs.promises.mkdir(logsDir, { recursive: true });
    }

    // Clear existing log file on startup
    await fs.promises.writeFile(
      this.logFilePath,
      `[${new Date().toISOString()}] Console capture initialized\n`,
    );
  }

  static getInstance(maxLines?: number): ConsoleCapture {
    if (!ConsoleCapture.instance) {
      ConsoleCapture.instance = new ConsoleCapture(maxLines);
    }
    return ConsoleCapture.instance;
  }

  private async processQueue(): Promise<void> {
    if (this.isWriting || this.writeQueue.length === 0) return;

    this.isWriting = true;

    try {
      const lines = this.writeQueue.splice(0, this.writeQueue.length);
      const content = lines.join("");

      await fs.promises.appendFile(this.logFilePath, content);
      this.lineCount += lines.length;

      // Simple rotation - if file gets too big, truncate it
      if (this.lineCount > this.maxLines) {
        await this.rotateLogFileAsync();
      }
    } catch (err) {
      // Fallback to original console if file write fails
      this.originalConsole?.error("[ConsoleCapture] Failed to write:", err);
    } finally {
      this.isWriting = false;
      // Process any remaining items in queue
      if (this.writeQueue.length > 0) {
        setImmediate(() => {
          this.processQueue().catch((e: Error) => {
            this.originalConsole?.error("[ConsoleCapture] Queue processing error:", e);
          });
        });
      }
    }
  }

  private async rotateLogFileAsync(): Promise<void> {
    try {
      // Read current content
      const content = await fs.promises.readFile(this.logFilePath, "utf-8");
      const lines = content.split("\n");

      // Keep only the last half of max lines
      const keepLines = Math.floor(this.maxLines / 2);
      const newContent = lines.slice(-keepLines).join("\n");

      await fs.promises.writeFile(this.logFilePath, newContent);
      this.lineCount = keepLines;

      console.log(`[ConsoleCapture] Rotated log file, kept last ${keepLines} lines`);
    } catch (err) {
      console.error("[ConsoleCapture] Failed to rotate log file:", err);
    }
  }

  start(): void {
    if (this.isCapturing) return;

    this.originalConsole = {
      log: console.log.bind(console),
      error: console.error.bind(console),
      warn: console.warn.bind(console),
      info: console.info.bind(console),
    };

    const queueWrite = (level: string, args: unknown[]) => {
      const timestamp = new Date().toISOString();
      const message = args
        .map((arg) => {
          if (typeof arg === "object") {
            try {
              return JSON.stringify(arg);
            } catch {
              return String(arg);
            }
          }
          return String(arg);
        })
        .join(" ");

      const line = `[${timestamp}] [${level}] ${message}\n`;
      this.writeQueue.push(line);
      this.processQueue().catch((err: Error) => {
        this.originalConsole?.error("[ConsoleCapture] Failed to process queue:", err);
      });
    };

    console.log = (...args: unknown[]) => {
      this.originalConsole!.log(...args);
      queueWrite("LOG", args);
    };

    console.error = (...args: unknown[]) => {
      this.originalConsole!.error(...args);
      queueWrite("ERROR", args);
    };

    console.warn = (...args: unknown[]) => {
      this.originalConsole!.warn(...args);
      queueWrite("WARN", args);
    };

    console.info = (...args: unknown[]) => {
      this.originalConsole!.info(...args);
      queueWrite("INFO", args);
    };

    this.isCapturing = true;
    console.log("[ConsoleCapture] Started capturing console output to", this.logFilePath);
  }

  stop(): void {
    if (!this.isCapturing || !this.originalConsole) return;

    console.log = this.originalConsole.log;
    console.error = this.originalConsole.error;
    console.warn = this.originalConsole.warn;
    console.info = this.originalConsole.info;

    this.isCapturing = false;
    console.log("[ConsoleCapture] Stopped capturing console output");
  }

  getLogFilePath(): string {
    return this.logFilePath;
  }

  getLineCount(): number {
    return this.lineCount;
  }
}

export const consoleCapture = ConsoleCapture.getInstance(1000);
