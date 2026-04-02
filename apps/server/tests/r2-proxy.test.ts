import { describe, expect, test, mock } from "bun:test";
import { handleR2Proxy } from "../src/server.handlers/r2-proxy";

describe("R2 Proxy Handler", () => {
  test("should return null for non-r2 paths", async () => {
    const req = new Request("http://localhost:3000/health");
    const res = await handleR2Proxy(req, "/health");
    expect(res).toBeNull();
  });

  test("should return 404 for unknown providers", async () => {
    const req = new Request("http://localhost:3000/r2/unknown/file.js");
    const res = await handleR2Proxy(req, "/r2/unknown/file.js");
    expect(res?.status).toBe(404);
    const body = await res?.json();
    expect(body.error).toBe("Unknown R2 provider");
  });

  test("should proxy valid r2 requests (mocked fetch)", async () => {
    // Mock the global fetch
    const originalFetch = global.fetch;
    global.fetch = mock(async (url: string) => {
      if (url.startsWith("https://r2hacksaw.cashflowcasino.com/games/1001/index.html")) {
        return new Response("mock hacksaw content", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        });
      }
      return new Response("not found", { status: 404 });
    });

    try {
      const req = new Request("http://localhost:3000/r2/hacksaw/games/1001/index.html");
      const res = await handleR2Proxy(req, "/r2/hacksaw/games/1001/index.html");

      expect(res?.status).toBe(200);
      expect(res?.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(res?.headers.get("Cache-Control")).toContain("public");
      
      const text = await res?.text();
      expect(text).toBe("mock hacksaw content");
      
      // Verify fetch was called with correct URL
      expect(global.fetch).toHaveBeenCalledWith(
        "https://r2hacksaw.cashflowcasino.com/games/1001/index.html",
        expect.anything()
      );
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("should handle query parameters", async () => {
    const originalFetch = global.fetch;
    global.fetch = mock(async (url: string) => {
      if (url.includes("?v=1.0")) {
        return new Response("versioned content", { status: 200 });
      }
      return new Response("no version", { status: 200 });
    });

    try {
      const req = new Request("http://localhost:3000/r2/relax/assets/logo.png?v=1.0");
      const res = await handleR2Proxy(req, "/r2/relax/assets/logo.png");

      expect(res?.status).toBe(200);
      expect(global.fetch).toHaveBeenCalledWith(
        "https://r2relax.cashflowcasino.com/assets/logo.png?v=1.0",
        expect.anything()
      );
    } finally {
      global.fetch = originalFetch;
    }
  });

  test("should return R2 error status if fetch fails (e.g. 404 from bucket)", async () => {
    const originalFetch = global.fetch;
    global.fetch = mock(async () => {
      return new Response("bucket 404", { status: 404 });
    });

    try {
      const req = new Request("http://localhost:3000/r2/slots/invalid.js");
      const res = await handleR2Proxy(req, "/r2/slots/invalid.js");

      expect(res?.status).toBe(404);
      const text = await res?.text();
      expect(text).toBe("bucket 404");
    } finally {
      global.fetch = originalFetch;
    }
  });
});
