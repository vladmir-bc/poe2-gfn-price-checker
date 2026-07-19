import { describe, expect, it } from "vitest";
import { getGfnGalleryRoot } from "@ipc/gfn-gallery-settings";

describe("getGfnGalleryRoot", () => {
  it("reads the nested format used by current GeForce NOW releases", () => {
    expect(
      getGfnGalleryRoot({
        settings: {
          currentDirectoryV2: "/Users/player/Pictures/GFN",
        },
      }),
    ).toBe("/Users/player/Pictures/GFN");
  });

  it("keeps compatibility with the legacy top-level format", () => {
    expect(
      getGfnGalleryRoot({ currentDirectoryV2: "/Users/player/Movies/GFN" }),
    ).toBe("/Users/player/Movies/GFN");
  });

  it("ignores missing, blank, and malformed values", () => {
    expect(getGfnGalleryRoot(undefined)).toBeUndefined();
    expect(getGfnGalleryRoot({ settings: { currentDirectoryV2: "  " } })).toBeUndefined();
    expect(getGfnGalleryRoot({ settings: "invalid" })).toBeUndefined();
  });
});
