import { describe, expect, it } from "vitest";
import { createTestItem, createTestStatFilter } from "@specs/helper";
import { ItemCategory } from "@/parser/meta";
import { applyAnointmentRules } from "@/web/price-check/filters/pseudo/anointments";

describe("standalone anointment defaults", () => {
  it("does not force an exact anointment match on a corrupted amulet", () => {
    const anointment = {
      ...createTestStatFilter(),
      text: "Allocates Mystical Rage",
      oils: ["Liquid Envy", "Liquid Disgust", "Liquid Despair"],
      disabled: false,
    };
    const item = {
      ...createTestItem(),
      category: ItemCategory.Amulet,
      isCorrupted: true,
    };

    applyAnointmentRules([anointment], item);

    expect(anointment.disabled).toBe(true);
    expect(anointment.hidden).toBeUndefined();
  });
});
