const LOG_LEVEL = process.env["LOG_LEVEL"] || (process.env["NODE_ENV"] === "production" ? "info" : "debug");

const levelPriority: Record<string, number> = {
  trace: 0,
  debug: 1,
  info: 2,
  warn: 3,
  error: 4,
  silent: 5,
};

function shouldLog(level: string): boolean {
  const current = levelPriority[LOG_LEVEL] ?? 2;
  const target = levelPriority[level] ?? 2;
  return target >= current;
}

function formatMessage(level: string, message: string, ...args: unknown[]): string {
  const formatted = args.length > 0 ? `${message} ${args.map((a) => formatArg(a)).join(" ")}` : message;
  return `[${level.toUpperCase()}] ${formatted}`;
}

function formatArg(arg: unknown): string {
  if (arg instanceof Error) {
    return `${arg.message}${arg.stack ? `\n${arg.stack}` : ""}`;
  }
  if (typeof arg === "object") {
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  }
  return String(arg);
}

export interface Logger {
  trace(message: string, ...args: unknown[]): void;
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}

class MinimalLogger implements Logger {
  trace(message: string, ...args: unknown[]): void {
    if (shouldLog("trace")) {
      console.log(formatMessage("trace", message, ...args));
    }
  }

  debug(message: string, ...args: unknown[]): void {
    if (shouldLog("debug")) {
      console.log(formatMessage("debug", message, ...args));
    }
  }

  info(message: string, ...args: unknown[]): void {
    if (shouldLog("info")) {
      console.log(formatMessage("info", message, ...args));
    }
  }

  warn(message: string, ...args: unknown[]): void {
    if (shouldLog("warn")) {
      console.warn(formatMessage("warn", message, ...args));
    }
  }

  error(message: string, ...args: unknown[]): void {
    if (shouldLog("error")) {
      console.error(formatMessage("error", message, ...args));
    }
  }
}

export const logger: Logger = new MinimalLogger();
