import { describe, expect, it } from "vitest";
import {
  clampPriceCheckPanelWidth,
  getPriceCheckPanelBounds,
} from "@/web/standalone/layout";

describe("standalone price-check layout", () => {
  it("keeps both panes usable at the minimum application width", () => {
    const bounds = getPriceCheckPanelBounds(920);

    expect(bounds.minLeft).toBeGreaterThanOrEqual(340);
    expect(bounds.minRight).toBeGreaterThanOrEqual(340);
    expect(bounds.defaultLeft + bounds.divider + bounds.minRight).toBeLessThanOrEqual(
      920,
    );
  });

  it("clamps a stale 800px saved width when the window becomes narrow", () => {
    expect(clampPriceCheckPanelWidth(800, 920)).toBeLessThanOrEqual(560);
  });

  it("allows a larger filters pane on a wide display", () => {
    const narrow = clampPriceCheckPanelWidth(800, 920);
    const wide = clampPriceCheckPanelWidth(800, 1320);

    expect(wide).toBeGreaterThan(narrow);
    expect(wide).toBeLessThanOrEqual(800);
  });
});
