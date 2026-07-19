import { describe, expect, it } from "vitest";
import { MANUAL_UPDATE_POLICY } from "@/web/settings/update-policy";

describe("manual update policy", () => {
  it("never downloads or installs releases automatically", () => {
    expect(MANUAL_UPDATE_POLICY.delivery).toBe("manual-after-review");
    expect(MANUAL_UPDATE_POLICY.supportsBackgroundInstall).toBe(false);
  });

  it("links to this project's release history", () => {
    expect(MANUAL_UPDATE_POLICY.releaseUrl).toBe(
      "https://github.com/vladmir-bc/poe2-gfn-price-checker/releases",
    );
  });
});
