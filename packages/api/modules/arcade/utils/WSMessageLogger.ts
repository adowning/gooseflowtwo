import fs from "fs";
import path from "path";

export interface WSMessageLog {
  timestamp: string;
  direction: "IN" | "OUT";
  action?: string;
  rawData: string;
  decodedData?: unknown;
  metadata?: Record<string, unknown>;
}

/**
 * Circular buffer logger for WebSocket messages.
 * Keeps only the last N messages to prevent memory bloat.
 */
export class WSMessageLogger {
  private static instance: WSMessageLogger;
  private buffer: WSMessageLog[] = [];
  private readonly maxSize: number;
  private logFilePath: string;
  private consoleLogPath: string;
  private isEnabled: boolean = true;

  private constructor(maxSize: number = 30) {
    this.maxSize = maxSize;
    // Store logs in the workspace root for easy access
    this.logFilePath = path.resolve(process.cwd(), "logs", "ws-messages.json");
    this.consoleLogPath = path.resolve(process.cwd(), "logs", "server-console.log");

    // Ensure logs directory exists
    const logsDir = path.dirname(this.logFilePath);
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
  }

  static getInstance(maxSize?: number): WSMessageLogger {
    if (!WSMessageLogger.instance) {
      WSMessageLogger.instance = new WSMessageLogger(maxSize);
    }
    return WSMessageLogger.instance;
  }

  /**
   * Log an incoming message (client -> server)
   */
  logIncoming(rawData: string | ArrayBuffer, decodedData?: unknown, action?: string): void {
    if (!this.isEnabled) return;

    let rawStr: string;
    if (typeof rawData === "string") {
      rawStr = rawData;
    } else {
      // Convert ArrayBuffer to hex string for logging
      const view = new Uint8Array(rawData);
      rawStr = Array.from(view)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" ");
    }

    const entry: WSMessageLog = {
      timestamp: new Date().toISOString(),
      direction: "IN",
      action,
      rawData: rawStr.substring(0, 1000), // Limit size
      decodedData: decodedData ? this.sanitizeForJSON(decodedData) : undefined,
    };

    this.addToBuffer(entry);
  }

  /**
   * Log an outgoing message (server -> client)
   */
  logOutgoing(
    rawData: string | ArrayBuffer | Uint8Array,
    decodedData?: unknown,
    action?: string,
  ): void {
    if (!this.isEnabled) return;

    let rawStr: string;
    if (typeof rawData === "string") {
      rawStr = rawData;
    } else if (rawData instanceof Uint8Array) {
      rawStr = Array.from(rawData)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" ");
    } else {
      const view = new Uint8Array(rawData);
      rawStr = Array.from(view)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" ");
    }

    const entry: WSMessageLog = {
      timestamp: new Date().toISOString(),
      direction: "OUT",
      action,
      rawData: rawStr.substring(0, 1000), // Limit size
      decodedData: decodedData ? this.sanitizeForJSON(decodedData) : undefined,
    };

    this.addToBuffer(entry);
  }

  /**
   * Add entry to circular buffer and persist to file
   */
  private addToBuffer(entry: WSMessageLog): void {
    this.buffer.push(entry);

    // Remove oldest if over capacity
    while (this.buffer.length > this.maxSize) {
      this.buffer.shift();
    }

    // Persist immediately
    this.persist();
  }

  /**
   * Write buffer to JSON file
   */
  private persist(): void {
    try {
      const data = {
        lastUpdated: new Date().toISOString(),
        messageCount: this.buffer.length,
        messages: this.buffer,
      };
      fs.writeFileSync(this.logFilePath, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error("[WSMessageLogger] Failed to persist logs:", err);
    }
  }

  /**
   * Sanitize data to ensure it's JSON-serializable
   */
  private sanitizeForJSON(data: unknown): unknown {
    if (data === null || data === undefined) return data;
    if (typeof data === "string" || typeof data === "number" || typeof data === "boolean")
      return data;
    if (data instanceof ArrayBuffer) {
      return "[ArrayBuffer]";
    }
    if (data instanceof Uint8Array) {
      return `[Uint8Array: ${Array.from(data.slice(0, 20))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" ")}${data.length > 20 ? "..." : ""}]`;
    }
    if (Array.isArray(data)) {
      return data.map((item) => this.sanitizeForJSON(item));
    }
    if (typeof data === "object") {
      const sanitized: Record<string, unknown> = {};
      const obj = data as Record<string, unknown>;
      for (const key of Object.keys(obj)) {
        try {
          sanitized[key] = this.sanitizeForJSON(obj[key]);
        } catch {
          sanitized[key] = "[Unserializable]";
        }
      }
      return sanitized;
    }
    return String(data);
  }

  /**
   * Get current buffer contents
   */
  getBuffer(): WSMessageLog[] {
    return [...this.buffer];
  }

  /**
   * Clear the buffer
   */
  clear(): void {
    this.buffer = [];
    this.persist();
  }

  /**
   * Enable/disable logging
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * Get the log file path
   */
  getLogFilePath(): string {
    return this.logFilePath;
  }

  /**
   * Get the console log file path
   */
  getConsoleLogPath(): string {
    return this.consoleLogPath;
  }
}

/**
 * Global WS logger instance (30 message circular buffer)
 */
export const wsLogger = WSMessageLogger.getInstance(30);
