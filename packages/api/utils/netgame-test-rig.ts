/**
 * NetGame WebSocket Test Rig
 *
 * Connects to NetGame demo server and issues requests from ngdata.json
 * in sequence, waiting for responses between each request.
 * Extracts sessionId from CheckBrokenGameResponse and uses it for subsequent requests.
 *
 * Usage:
 *   bun run packages/api/src/utils/netgame-test-rig.ts
 *   bun run packages/api/src/utils/netgame-test-rig.ts --url=ws://localhost:3000/ws/netgame
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { logger } from "./logger";

// Parse command line args for custom URL
const args = process.argv.slice(2);
const urlArg = args.find((arg) => arg.startsWith("--url="));
const TARGET_WS_URL = urlArg ? urlArg.split("=")[1] : "wss://demo.netgame.com/ws/game";
const NGDATA_PATH = join(__dirname, "ngdata.json");

interface NetGameMessage {
  action: string;
  sesId?: string | false;
  data?: unknown;
  result?: boolean;
}

/**
 * Parse ngdata.json file to extract request/response pairs
 */
function parseNgdataFile(
  content: string,
): Array<{ request: NetGameMessage; response?: NetGameMessage }> {
  const lines = content.trim().split("\n");
  const messages: Array<{
    request: NetGameMessage;
    response?: NetGameMessage;
  }> = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim();
    if (!line) continue;

    // Split by tab to separate JSON from metadata
    const parts = line.split("\t");
    const jsonStr = parts[0]!;

    try {
      const parsed = JSON.parse(jsonStr) as NetGameMessage;
      const action = parsed.action;

      // Determine if this is a request or response
      if (action.endsWith("Request")) {
        messages.push({ request: parsed });
      } else if (
        action.endsWith("Response") ||
        action === "SyncTime" ||
        action === "FishGameRequestTableList"
      ) {
        // This is a response, attach it to the last request
        const lastRequest = messages[messages.length - 1];
        if (lastRequest) {
          lastRequest.response = parsed;
        }
      }
    } catch (error) {
      logger.error(`Failed to parse line ${i + 1}: ${error}`);
    }
  }

  return messages;
}

/**
 * Send a message and wait for a response
 */
function sendAndWait(
  ws: WebSocket,
  message: NetGameMessage,
  expectedAction: string,
): Promise<NetGameMessage> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      ws.removeEventListener("message", onMessage);
      reject(new Error(`Timeout waiting for ${expectedAction}`));
    }, 10000);

    const onMessage = (event: MessageEvent) => {
      try {
        const response = JSON.parse(event.data) as NetGameMessage;

        if (response.action === expectedAction) {
          clearTimeout(timeout);
          ws.removeEventListener("message", onMessage);
          resolve(response);
        }
      } catch (error) {
        logger.error("Failed to parse response: " + error);
      }
    };

    ws.addEventListener("message", onMessage);
    ws.send(JSON.stringify(message));
  });
}

/**
 * Main test function
 */
async function runTest(): Promise<void> {
  logger.info("[NetGame Test Rig] Starting...");
  logger.info(`[NetGame Test Rig] Target URL: ${TARGET_WS_URL}`);
  logger.info("[NetGame Test Rig] Connecting...");

  // Read and parse ngdata.json
  const ngdataContent = readFileSync(NGDATA_PATH, "utf-8");
  const messages = parseNgdataFile(ngdataContent);

  logger.info(
    `[NetGame Test Rig] Parsed ${messages.length} request/response pairs from ngdata.json`,
  );

  // Connect to WebSocket
  const ws = new WebSocket("ws://fixme.com");

  await new Promise<void>((resolve, reject) => {
    ws.addEventListener("open", () => {
      logger.info("[NetGame Test Rig] Connected!");
      resolve();
    });

    ws.addEventListener("error", (error) => {
      logger.error("[NetGame Test Rig] Connection error: " + error);
      reject(error);
    });
  });

  let sessionId = "";

  // Process each request in sequence
  for (let i = 0; i < messages.length; i++) {
    const { request, response: expectedResponse } = messages[i]!;

    logger.info(`\n[NetGame Test Rig] Step ${i + 1}/${messages.length}`);
    logger.info(`[NetGame Test Rig] Sending: ${request.action}`);

    // Replace sessionId if we have one
    if (sessionId && request.sesId === "") {
      request.sesId = sessionId;
      logger.info(`[NetGame Test Rig] Using sessionId: ${sessionId}`);
    }

    try {
      const expectedAction =
        expectedResponse?.action || request.action.replace("Request", "Response");
      const response = await sendAndWait(ws, request, expectedAction);

      logger.info(`[NetGame Test Rig] Received: ${response.action}`);

      // Extract sessionId from CheckBrokenGameResponse
      if (response.action === "CheckBrokenGameResponse" && response.sesId) {
        sessionId = response.sesId;
        logger.info(`[NetGame Test Rig] Extracted sessionId: ${sessionId}`);
      }

      // Log response data (truncated for large responses)
      if (response.data) {
        const dataStr = JSON.stringify(response.data);
        if (dataStr.length > 200) {
          logger.info(`[NetGame Test Rig] Response data: ${dataStr.substring(0, 200)}...`);
        } else {
          logger.info(`[NetGame Test Rig] Response data: ${dataStr}`);
        }
      }
    } catch (error) {
      logger.error(`[NetGame Test Rig] Error at step ${i + 1}: ${error}`);
      break;
    }
  }

  logger.info("\n[NetGame Test Rig] Test complete!");
  ws.close();
}

// Run the test
runTest().catch((error) => {
  logger.error("[NetGame Test Rig] Fatal error: " + error);
  process.exit(1);
});
