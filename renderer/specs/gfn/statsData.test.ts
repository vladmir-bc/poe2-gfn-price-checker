import { describe, expect, it } from "vitest";
import { __testExports } from "@/assets/data";

describe("PoE 2 option stat matching", () => {
  it("prefers the generic option matcher over an expanded duplicate", () => {
    const expanded = {
      stat: {
        ref: "Allocates Mystical Rage",
        better: 1,
        matchers: [{ string: "Allocates Mystical Rage" }],
        trade: {
          ids: {
            explicit: ["explicit.stat_2954116742|52764"],
          },
        },
      },
      matcher: { string: "Allocates Mystical Rage" },
    };
    const generic = {
      stat: {
        ref: "Allocates #",
        better: 0,
        matchers: [{ string: "Allocates Mystical Rage", value: 52764 }],
        trade: {
          ids: {
            explicit: ["explicit.stat_2954116742"],
          },
          option: true as const,
        },
      },
      matcher: { string: "Allocates Mystical Rage", value: 52764 },
    };

    const result = __testExports.preferOptionMatcher([
      expanded,
      generic,
    ] as never);

    expect(result[0]).toBe(generic);
    expect(result[0].matcher.value).toBe(52764);
    expect(result[0].stat.ref).toBe("Allocates #");
  });
});
