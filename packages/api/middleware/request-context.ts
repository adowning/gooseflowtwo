/**
 * Request Context Middleware
 *
 * Captures request context (requestId, userId) and makes it available
 * to the logger for structured logging.
 *
 * Usage with Hono:
 *   import { requestContextMiddleware } from "@cashflow/api/middleware/request-context";
 *   app.use(requestContextMiddleware);
 *
 * Usage with Bun.serve:
 *   import { createRequestContext } from "@cashflow/api/middleware/request-context";
 *   // In fetch handler:
 *   const ctx = createRequestContext(request);
 *   // ... handle request ...
 *   ctx.addHeadersToResponse(response);
 */

import { createMiddleware } from "hono/factory";
import { randomUUID } from "node:crypto";

/** Context variables set by the middleware */
export type RequestContextVariables = {
  requestId: string;
  userId: string | undefined;
  operation: string | undefined;
};

/**
 * Hono middleware that captures request context.
 *
 * - Generates or extracts requestId from x-request-id header
 * - Captures userId when authenticated (requires session to be set in context)
 * - Stores operation name when provided
 * - Adds requestId to response headers
 */
export const requestContextMiddleware = createMiddleware<{ Variables: RequestContextVariables }>(
  async (c, next) => {
    const requestId = c.req.header("x-request-id") || randomUUID();
    const operation = c.req.header("x-operation");

    // Try to get userId from existing context (set by auth middleware)
    // The auth middleware sets userId on the context after authentication
    const userId = c.get("userId") as string | undefined;

    // Store in context for access by other middleware/handlers
    c.set("requestId", requestId);
    c.set("userId", userId);
    c.set("operation", operation);

    // Add request ID to response headers
    c.header("x-request-id", requestId);

    await next();
  },
);

/**
 * Creates a request context for use outside of Hono apps (e.g., Bun.serve handlers).
 *
 * @param request - The incoming Request object
 * @returns Request context with requestId, userId, and methods to update/finalize
 */
export function createRequestContext(request: Request): RequestContext {
  const requestId = request.headers.get("x-request-id") || randomUUID();
  let userId: string | undefined;
  let operation: string | undefined;

  return {
    requestId,
    get userId() {
      return userId;
    },
    setUserId(id: string) {
      userId = id;
    },
    get operation() {
      return operation;
    },
    setOperation(op: string) {
      operation = op;
    },
    /**
     * Adds request context headers to a Response or ResponseInit.
     * Call this before returning the response.
     */
    addHeadersToResponse(response: Response): Response {
      const headers = new Headers(response.headers);
      headers.set("x-request-id", requestId);
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    },
  };
}

/**
 * Request context object returned by createRequestContext.
 */
export interface RequestContext {
  requestId: string;
  userId: string | undefined;
  setUserId: (id: string) => void;
  operation: string | undefined;
  setOperation: (op: string) => void;
  addHeadersToResponse: (response: Response) => Response;
}
