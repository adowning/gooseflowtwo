import fs from "fs";
import path from "path";

// Config loaded from validated server env and local arcade_config.json
export const ServerConfig = (() => {
  try {
    const configPath = path.resolve("./arcade_config.json");
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, "utf8"));
    }
    // Fallback or dev defaults
    return {
      port: "8080/tcp",
      timezone: "UTC",
      host: "localhost",
      prefix: "http://",
      ssl: false,
    };
  } catch {
    console.warn("Could not load arcade_config.json, using defaults.");
    return {
      port: "8080/tcp",
      timezone: "UTC",
    };
  }
})();
