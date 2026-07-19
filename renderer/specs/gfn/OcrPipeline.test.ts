import { beforeAll, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import type { BaseType } from "@/assets/data";
import { buildClipboardFromOcr } from "@/gfn/OcrItemBuilder";
import { parseClipboard } from "@/parser";
import { initUiModFilters } from "@/web/price-check/filters/create-stat-filters";
import { FilterTag } from "@/web/price-check/filters/interfaces";
import { setupTests } from "@specs/vitest.setup";

const solarAmulet: BaseType = {
  name: "Solar Amulet",
  refName: "Solar Amulet",
  namespace: "ITEM",
  icon: "",
  tags: [],
  craftable: { category: "Amulet" as never },
};

describe("GFN OCR to price-filter pipeline", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("keeps a corrupted amulet anointment visible but disabled", () => {
    const result = buildClipboardFromOcr(
      [
        "FATE CHOKER",
        "SOLAR AMULET",
        "AMULET",
        "REQUIRES: LEVEL 60",
        "ALLOCATES MYSTICAL RAGE",
        "+14 TO SPIRIT",
        "+30 TO STRENGTH",
        "CORRUPTED",
      ].map((text, index) => ({
        text,
        confidence: 0.98,
        x: 0.65,
        y: 0.8 - index * 0.03,
        width: 0.3,
        height: 0.018,
      })),
      [solarAmulet],
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const parsed = parseClipboard(result.clipboard);
    expect(parsed.isOk()).toBe(true);
    if (parsed.isErr()) return;
    expect(parsed.value.isCorrupted).toBe(true);

    const filters = initUiModFilters(parsed.value, {
      searchStatRange: 10,
      defaultAllSelected: false,
    });
    const anointment = filters.find(
      (filter) => filter.tag === FilterTag.Enchant && filter.oils,
    );
    expect(anointment).toMatchObject({
      text: "Allocates Mystical Rage",
      disabled: true,
    });
  });
});
