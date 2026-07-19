import { describe, expect, it } from "vitest";
import type { BaseType } from "@/assets/data";
import { buildClipboardFromOcr } from "@/gfn/OcrItemBuilder";
import type { GfnOcrLine } from "../../../ipc/types";

const catalog: BaseType[] = [
  {
    name: "Grand Cuisses",
    refName: "Grand Cuisses",
    namespace: "ITEM",
    icon: "",
    tags: [],
    craftable: { category: "Boots" as never },
  },
  {
    name: "Ab Aeterno",
    refName: "Ab Aeterno",
    namespace: "UNIQUE",
    icon: "",
    tags: [],
    unique: { base: "Grand Cuisses" },
  },
  {
    name: "Rider Bow",
    refName: "Rider Bow",
    namespace: "ITEM",
    icon: "",
    tags: [],
    craftable: { category: "Bow" as never },
  },
  {
    name: "Divine Orb",
    refName: "Divine Orb",
    namespace: "ITEM",
    icon: "",
    tags: [],
    craftable: { category: "Currency" as never },
  },
  {
    name: "Shrine Sceptre",
    refName: "Shrine Sceptre",
    namespace: "ITEM",
    icon: "",
    tags: [],
    craftable: { category: "Sceptre" as never },
  },
  {
    name: "Solar Amulet",
    refName: "Solar Amulet",
    namespace: "ITEM",
    icon: "",
    tags: [],
    craftable: { category: "Amulet" as never },
  },
  {
    name: "Spark",
    refName: "Spark",
    namespace: "GEM",
    icon: "",
    tags: [],
    gem: {},
  },
];

describe("buildClipboardFromOcr", () => {
  it("builds a unique item from its title and base", () => {
    const result = buildClipboardFromOcr(
      makeLines([
        "Ab Aeterno",
        "Grand Cuisses",
        "Boots",
        "Quality: +20%",
        "Armour: 720",
        "Item Level: 82",
        "+30 to Strength",
      ]),
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rarity).toBe("Unique");
    expect(result.clipboard).toContain("Rarity: Unique\nAb Aeterno\nGrand Cuisses");
    expect(result.clipboard).toContain("Item Level: 82");
    expect(result.clipboard).toContain("+30 to Strength");
  });

  it("recognizes a rare name above an exact base type", () => {
    const result = buildClipboardFromOcr(
      makeLines([
        "Oblivion Strike",
        "Rider Bow",
        "Bow",
        "Physical Damage: 36-61",
        "Critical Hit Chance: 5.00%",
        "Attacks per Second: 1.20",
        "Requires: Level 51, 103 Dex",
        "Item Level: 80",
        "Adds 5 to 82 Lightning Damage",
      ]),
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rarity).toBe("Rare");
    expect(result.clipboard).toContain("Rarity: Rare\nOblivion Strike\nRider Bow");
    expect(result.clipboard).toContain("Physical Damage: 36-61");
  });

  it("keeps currency descriptions out of the generated item text", () => {
    const result = buildClipboardFromOcr(
      makeLines(["Divine Orb", "Currency", "Stack Size: 3/20", "Randomises modifier values"]),
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rarity).toBe("Currency");
    expect(result.clipboard).toContain("Rarity: Currency\nDivine Orb");
    expect(result.clipboard).not.toContain("Randomises modifier values");
  });

  it("returns review text when no catalog item can be identified", () => {
    const result = buildClipboardFromOcr(makeLines(["Unknown Thing", "Item Level: 80"]), catalog);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.rawText).toContain("Unknown Thing");
  });

  it("normalizes the all-caps font returned by macOS Vision", () => {
    const result = buildClipboardFromOcr(
      makeLines([
        "DUSK RAM",
        "SHRINE SCEPTRE",
        "SCEPTRE",
        "QUALITY: +20%",
        "SPIRIT: 203",
        "REQUIRES: LEVEL 59, 17 STR, 38 INT",
        "33% INCREASED SPIRIT",
      ]),
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rarity).toBe("Rare");
    expect(result.clipboard).toContain("Quality: +20%");
    expect(result.clipboard).toContain("Requires: Level 59, 17 Str, 38 Int");
    expect(result.clipboard).not.toContain("\nSCEPTRE\n");
  });

  it("excludes hideout labels and the unusable-item warning near a tooltip", () => {
    const itemLines = makeLines([
      "DUSK RAM",
      "SHRINE SCEPTRE",
      "SCEPTRE",
      "QUALITY: +20%",
      "SPIRIT: 203",
      "REQUIRES: LEVEL 59, 17 STR, 38 INT",
      "15% INCREASED SPIRIT",
      "CANNOT USE THIS ITEM. ITS STATS WILL BE IGNORED",
      "+3 TO LEVEL OFALL PROJECTILE SKILLS",
      "SHIFT ALT PRICE CHECK",
      "+41 TO MAXIMUM MANA",
    ]);
    const result = buildClipboardFromOcr(
      [
        ...itemLines,
        {
          text: "Map Device",
          confidence: 0.99,
          x: 0.12,
          y: 0.79,
          width: 0.07,
          height: 0.018,
        },
        {
          text: "Waypoint",
          confidence: 0.99,
          x: 0.15,
          y: 0.755,
          width: 0.06,
          height: 0.018,
        },
      ],
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.clipboard).toContain("15% INCREASED SPIRIT");
    expect(result.clipboard).not.toContain("Map Device");
    expect(result.clipboard).not.toContain("Waypoint");
    expect(result.clipboard).not.toContain("CANNOT USE THIS ITEM");
    expect(result.clipboard).toContain("+3 TO Level OF ALL PROJECTILE SKILLS");
    expect(result.clipboard).not.toContain("PRICE CHECK");
  });

  it("marks an amulet allocation as an enchant so it is not selected by default", () => {
    const result = buildClipboardFromOcr(
      makeLines([
        "FATE CHOKER",
        "SOLAR AMULET",
        "AMULET",
        "REQUIRES: LEVEL 60",
        "ALLOCATES MYSTICAL RAGE",
        "+14 TO SPIRIT",
        "+30 TO STRENGTH",
      ]),
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.clipboard).toContain(
      "ALLOCATES MYSTICAL RAGE (enchant)\n--------\n+14 TO SPIRIT",
    );
  });

  it("recognizes a magic item whose title includes its base type", () => {
    const result = buildClipboardFromOcr(
      makeLines([
        "Vicious Rider Bow",
        "Bow",
        "Physical Damage: 36-61",
        "Item Level: 80",
      ]),
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rarity).toBe("Magic");
    expect(result.clipboard).toContain(
      "Rarity: Magic\nVicious Rider Bow\nRider Bow",
    );
  });

  it("recognizes a skill gem and keeps its searchable properties", () => {
    const result = buildClipboardFromOcr(
      makeLines(["Spark", "Skill Gem", "Level: 19", "Quality: +20%"]),
      catalog,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rarity).toBe("Gem");
    expect(result.clipboard).toContain("Rarity: Gem\nSpark");
    expect(result.clipboard).toContain("Level: 19");
    expect(result.clipboard).toContain("Quality: +20%");
  });
});

function makeLines(text: string[]): GfnOcrLine[] {
  return text.map((value, index) => ({
    text: value,
    confidence: 0.98,
    x: 0.31,
    y: 0.9 - index * 0.035,
    width: 0.38,
    height: 0.018,
  }));
}
