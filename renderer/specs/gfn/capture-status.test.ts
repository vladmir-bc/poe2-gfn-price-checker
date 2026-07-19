import { describe, expect, it } from "vitest";
import { shouldApplyCaptureStatus } from "@/gfn/capture-status";

describe("shouldApplyCaptureStatus", () => {
  it("keeps the item-specific ready message when the watcher reports generic completion", () => {
    expect(
      shouldApplyCaptureStatus(
        { state: "ready", message: "Fate Choker · 96% OCR confidence" },
        { state: "ready", message: "Recognized 35 text lines" },
      ),
    ).toBe(false);
  });

  it("applies progress, errors, and the first ready status", () => {
    expect(
      shouldApplyCaptureStatus(
        { state: "ready", message: "Previous item" },
        { state: "processing", message: "Reading screenshot" },
      ),
    ).toBe(true);
    expect(
      shouldApplyCaptureStatus(
        { state: "processing", message: "Reading screenshot" },
        { state: "error", message: "OCR failed" },
      ),
    ).toBe(true);
    expect(
      shouldApplyCaptureStatus(
        { state: "watching", message: "Watching" },
        { state: "ready", message: "Recognized 35 text lines" },
      ),
    ).toBe(true);
  });
});
