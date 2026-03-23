import pino from "pino";

export const logger = pino({
  level: "debug",
  base: {},
});

export type Logger = typeof logger;
