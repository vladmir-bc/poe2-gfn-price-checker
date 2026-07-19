import { describe, expect, it } from "vitest";
import { __testExports } from "@/web/price-check/trade/pathofexile-trade";

describe("tradeIdToQuery", () => {
  it("appends the selected option to a generic trade stat id", () => {
    const query = __testExports.tradeIdToQuery(
      "explicit.stat_2954116742",
      {
        option: { value: 52764 },
        tradeId: ["explicit.stat_2954116742"],
        disabled: false,
      } as never,
    );

    expect(query.id).toBe("explicit.stat_2954116742|52764");
  });

  it("does not append a duplicate option to a fully qualified trade stat id", () => {
    const query = __testExports.tradeIdToQuery(
      "explicit.stat_2954116742|52764",
      {
        option: { value: 0 },
        tradeId: ["explicit.stat_2954116742|52764"],
        disabled: false,
      } as never,
    );

    expect(query.id).toBe("explicit.stat_2954116742|52764");
  });
});
