import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadForLang } from "@/assets/data";
import { setupTests } from "@specs/vitest.setup";

describe("GFN renderer data loading", () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    setupTests();
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("starts item and stat asset loading concurrently", async () => {
    let itemsResponseResolved = false;
    let statsStartedBeforeItemsResolved = false;

    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/items.ndjson")) {
        await new Promise((resolve) => setTimeout(resolve, 40));
        itemsResponseResolved = true;
      }
      if (url.includes("/stats.ndjson")) {
        statsStartedBeforeItemsResolved = !itemsResponseResolved;
      }
      return originalFetch(input, init);
    }) as typeof global.fetch;

    await loadForLang("en");

    expect(statsStartedBeforeItemsResolved).toBe(true);
  });
});
