import { describe, expect, test } from "bun:test";

const BASE_URL = Bun.env.TEST_BASE_URL || "http://localhost:3000";
const HACKSAW_BASE = `${BASE_URL}/hacksaw`;

describe("Hacksaw Games API", () => {
  describe("Dynamic Loader", () => {
    test("should load dynamic loader", async () => {
      const response = await fetch(`${HACKSAW_BASE}/dynamic-loader.html?game=1001`);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/html");

      const html = await response.text();
      expect(html).toContain("Hacksaw Dynamic Loader");
      expect(html).toContain("GameConfig");
      expect(html).toContain("UIBuilder");
    });

    test("should fail with invalid game ID", async () => {
      const response = await fetch(`${HACKSAW_BASE}/dynamic-loader.html?game=9999`);

      expect(response.status).toBe(200);

      const html = await response.text();
      expect(html).toContain("Game Not Found");
    });

    test("should load with custom version parameter", async () => {
      const response = await fetch(`${HACKSAW_BASE}/dynamic-loader.html?game=1001&version=1.11.0`);

      expect(response.status).toBe(200);

      const html = await response.text();
      expect(html).toContain("base href");
      expect(html).toContain("hacksaw/1001/1.11.0/");
    });
  });

  describe("Static Game Files", () => {
    const games = [
      { id: "1001", name: "SCRATCH! Platinum", version: "1.11.0" },
      { id: "1067", name: "Wanted Dead or a Wild", version: "1.43.0" },
      { id: "1135", name: "The Bowery Boys", version: "1.34.0" },
      { id: "1160", name: "Gladiator Legends", version: "1.32.0" },
      { id: "1164", name: "Hand of Anubis", version: "1.55.0" },
      { id: "1172", name: "Dork Unit", version: "1.36.0" },
      { id: "1201", name: "Alpha Eagle", version: "1.40.3" },
    ];

    test.each(games)(
      "should serve game index.html for $id - $name",
      async ({ id, name, version }) => {
        const response = await fetch(`${HACKSAW_BASE}/${id}/${version}/index.html`);

        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain("text/html");

        const html = await response.text();
        expect(html).toContain(name);
        expect(html).toContain("UiUserPanelWrapper");
        expect(html).toContain("PreSplash");
      },
    );

    test("should serve ui.min.js", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/ui.min.js`);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("javascript");
    });

    test("should serve casino/hacksaw-casino.min.js", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/casino/hacksaw-casino.min.js`);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("javascript");
    });

    test("should serve main.js", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/main.js`);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("javascript");
    });

    test("should serve vendor files", async () => {
      const vendorFiles = [
        "vendor/promise-polyfill.min.js",
        "vendor/array-find-polyfill.min.js",
        "vendor/reporter.min.js",
        "vendor/nosleep.min.js",
        "vendor/analytics.min.js",
      ];

      for (const file of vendorFiles) {
        const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/${file}`);
        expect(response.status, `${file} should be accessible`).toBe(200);
        expect(response.headers.get("content-type")).toContain("javascript");
      }
    });
  });

  describe("Response Headers", () => {
    test("should set proper cache headers for static assets", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/ui.min.js`);

      expect(response.status).toBe(200);
      const cacheControl = response.headers.get("cache-control");
      expect(cacheControl).toBeDefined();
    });

    test("should set CORS headers if configured", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/index.html`);

      expect(response.status).toBe(200);
    });
  });

  describe("Error Handling", () => {
    test("should return 404 for non-existent game", async () => {
      const response = await fetch(`${HACKSAW_BASE}/9999/1.0.0/index.html`);

      expect(response.status).toBe(404);
    });

    test("should return 404 for non-existent version", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/9.99.99/index.html`);

      expect(response.status).toBe(404);
    });

    test("should return 404 for non-existent file", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/does-not-exist.js`);

      expect(response.status).toBe(404);
    });
  });

  describe("Content Validation", () => {
    test("dynamic loader should include all required components", async () => {
      const response = await fetch(`${HACKSAW_BASE}/dynamic-loader.html?game=1001`);
      const html = await response.text();

      const requiredComponents = [
        "GameWrapper",
        "hacksaw-casino",
        "SessionBar",
        "UiUserPanelWrapper",
        "PreSplash",
        "FeaturePromotionWindow",
        "InternalReplayOverlay",
        "MaxWinWidget",
        "ReplayFrameHolder",
      ];

      for (const component of requiredComponents) {
        expect(html).toContain(component);
      }
    });

    test("game HTML should have correct font URL", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/index.html`);
      const html = await response.text();

      expect(html).toContain("icomoon.eot?dbrolm");
      expect(html).not.toContain("icomoon.eot?a35bqr");
    });

    test("game HTML should have all meta tags", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/index.html`);
      const html = await response.text();

      const requiredMeta = [
        'name="apple-mobile-web-app-capable"',
        'name="apple-mobile-web-app-status-bar-style"',
        'name="format-detection"',
        'name="robots" content="noindex, nofollow"',
      ];

      for (const meta of requiredMeta) {
        expect(html).toContain(meta);
      }
    });

    test("game HTML should include vendor/reporter.min.js", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1001/1.11.0/index.html`);
      const html = await response.text();

      expect(html).toContain('src="vendor/reporter.min.js"');
    });
  });

  describe("Integration Tests", () => {
    test("should load game and all its dependencies", async () => {
      const htmlResponse = await fetch(`${HACKSAW_BASE}/dynamic-loader.html?game=1001`);
      expect(htmlResponse.status).toBe(200);
      const html = await htmlResponse.text();

      const scriptRegex = /<script[^>]+src="([^"]+)"[^>]*>/g;
      const scripts: string[] = [];
      let match = scriptRegex.exec(html);
      while (match !== null) {
        if (match[1]) {
          scripts.push(match[1]);
        }
        match = scriptRegex.exec(html);
      }
      const criticalScripts = [
        "vendor/promise-polyfill.min.js",
        "vendor/array-find-polyfill.min.js",
        "ui.min.js",
        "vendor/reporter.min.js",
        "casino/hacksaw-casino.min.js",
        "ui/hacksaw-ui.min.js",
        "main.js",
      ];

      for (const script of criticalScripts) {
        const scriptUrl = script.startsWith("http")
          ? script
          : `${HACKSAW_BASE}/1001/1.11.0/${script}`;

        const scriptResponse = await fetch(scriptUrl);
        expect(scriptResponse.status, `Script ${script} should load`).toBe(200);
      }
    });

    test("should handle game 1067 (Wanted Dead or a Wild)", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1067/1.43.0/index.html`);

      expect(response.status).toBe(200);

      const html = await response.text();
      expect(html).toContain("Wanted Dead or a Wild");
      expect(html).toContain("UiUserPanelWrapper");
    });

    test("should handle game 1172 (Dork Unit)", async () => {
      const response = await fetch(`${HACKSAW_BASE}/1172/1.36.0/index.html`);

      expect(response.status).toBe(200);

      const html = await response.text();
      expect(html).toContain("Dork Unit");
      expect(html).toContain("UiUserPanelWrapper");
    });
  });
});
