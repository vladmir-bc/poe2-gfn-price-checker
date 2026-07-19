import { distance } from "fastest-levenshtein";
import type { BaseType } from "@/assets/data";
import type { GfnOcrLine } from "../../../ipc/types";

export interface OcrItemSuccess {
  ok: true;
  clipboard: string;
  itemName: string;
  baseType?: string;
  rarity: "Normal" | "Magic" | "Rare" | "Unique" | "Currency" | "Gem";
  confidence: number;
  warnings: string[];
  tooltipLines: string[];
}

export interface OcrItemFailure {
  ok: false;
  error: string;
  rawText: string;
}

export type OcrItemResult = OcrItemSuccess | OcrItemFailure;

interface PreparedLine extends GfnOcrLine {
  sourceIndex: number;
  normalized: string;
}

interface Candidate {
  item: BaseType;
  line: PreparedLine;
  exact: boolean;
  similarity: number;
  score: number;
}

const PROPERTY_PREFIXES = [
  "Quality:",
  "Physical Damage:",
  "Elemental Damage:",
  "Chaos Damage:",
  "Critical Hit Chance:",
  "Attacks per Second:",
  "Reload Time:",
  "Armour:",
  "Evasion Rating:",
  "Energy Shield:",
  "Runic Ward:",
  "Block Chance:",
  "Spirit:",
  "Stack Size:",
  "Map Tier:",
  "Waystone Tier:",
  "Level:",
];

const ITEM_TYPE_LABELS = new Set([
  "Amulet",
  "Belt",
  "Body Armour",
  "Boots",
  "Bow",
  "Buckler",
  "Charm",
  "Claw",
  "Crossbow",
  "Dagger",
  "Flail",
  "Focus",
  "Gem",
  "Gloves",
  "Helmet",
  "Jewel",
  "One Hand Axe",
  "One Hand Mace",
  "One Hand Sword",
  "Quiver",
  "Relic",
  "Ring",
  "Sceptre",
  "Shield",
  "Spear",
  "Staff",
  "Talisman",
  "Tablet",
  "Two Hand Axe",
  "Two Hand Mace",
  "Two Hand Sword",
  "Wand",
  "Warstaff",
  "Waystone",
]);

const FLAG_LINES = new Set([
  "Corrupted",
  "Unidentified",
  "Mirrored",
  "Sanctified",
  "Fractured Item",
]);

const INSTRUCTION_LINE = /^(?:Place into|Right click|Left click|Shift click|Hold |Press |Travel to|Ignore Player|Verified|Asking Price|Listed |Fee:)|CANNOT USE THIS ITEM|INSPEC|COMPARE|PRICE CHECK/i;

export function buildClipboardFromOcr(
  inputLines: GfnOcrLine[],
  catalog: BaseType[],
): OcrItemResult {
  const lines = prepareLines(inputLines);
  if (!lines.length) {
    return { ok: false, error: "No readable English text was found", rawText: "" };
  }
  if (!catalog.length) {
    return {
      ok: false,
      error: "Trade data is still loading; press Command+1 again",
      rawText: lines.map((line) => line.text).join("\n"),
    };
  }

  const candidate = findBestCandidate(lines, catalog);
  if (!candidate) {
    return {
      ok: false,
      error: "The item title or base type was not recognized",
      rawText: lines.map((line) => line.text).join("\n"),
    };
  }

  const tooltip = selectTooltipLines(lines, candidate.line);
  const identity = resolveIdentity(candidate, tooltip);
  const headerEnd = findHeaderEndIndex(identity, tooltip, candidate.line);
  const remaining = tooltip.slice(headerEnd + 1).filter((line) =>
    shouldKeepTooltipLine(line, identity),
  );

  const sections = classifySections(remaining, candidate.item);
  const header = ["Item Class: Item", `Rarity: ${identity.rarity}`, identity.itemName];
  if (identity.baseType) header.push(identity.baseType);

  const clipboard = [header, ...sections]
    .filter((section) => section.length)
    .map((section) => section.join("\n"))
    .join("\n--------\n");

  const warnings: string[] = [];
  const averageConfidence = tooltip.reduce((sum, line) => sum + line.confidence, 0) /
    Math.max(tooltip.length, 1);
  if (averageConfidence < 0.72) {
    warnings.push("Low OCR confidence; review the recognized text before trusting the price");
  }
  if (!sections.some((section) => section.some((line) => /\d/.test(line)))) {
    warnings.push("No numeric properties were recognized");
  }

  return {
    ok: true,
    clipboard,
    itemName: identity.itemName,
    baseType: identity.baseType,
    rarity: identity.rarity,
    confidence: Math.min(candidate.similarity, averageConfidence),
    warnings,
    tooltipLines: tooltip.map((line) => line.text),
  };
}

function prepareLines(inputLines: GfnOcrLine[]): PreparedLine[] {
  return inputLines
    .map((line, sourceIndex) => ({
      ...line,
      sourceIndex,
      text: normalizeVisibleText(line.text),
      normalized: normalizeForMatch(line.text),
    }))
    .filter((line) => line.text.length > 0 && line.confidence >= 0.25)
    .sort((a, b) => {
      const rowTolerance = Math.max(a.height, b.height) * 0.45;
      if (Math.abs(a.y - b.y) <= rowTolerance) return a.x - b.x;
      return b.y - a.y;
    });
}

function findBestCandidate(lines: PreparedLine[], catalog: BaseType[]) {
  const exactIndex = new Map<string, BaseType[]>();
  for (const item of catalog) {
    const normalized = normalizeForMatch(item.name);
    if (!normalized) continue;
    const existing = exactIndex.get(normalized) ?? [];
    existing.push(item);
    exactIndex.set(normalized, existing);
  }

  const candidates: Candidate[] = [];
  for (const line of lines) {
    for (const item of exactIndex.get(line.normalized) ?? []) {
      candidates.push(toCandidate(item, line, true, 1));
    }
  }

  for (const line of lines) {
    if (line.normalized.length < 4) continue;
    for (const item of catalog) {
      const itemName = normalizeForMatch(item.name);
      if (itemName.length < 4) continue;

      if (
        item.namespace === "ITEM" &&
        line.normalized !== itemName &&
        (line.normalized.endsWith(` ${itemName}`) || line.normalized.startsWith(`${itemName} `))
      ) {
        const similarity = itemName.length / line.normalized.length;
        candidates.push(toCandidate(item, line, false, Math.max(0.82, similarity)));
        continue;
      }

      if (Math.abs(itemName.length - line.normalized.length) > 3) continue;
      if (itemName[0] !== line.normalized[0]) continue;
      const similarity = 1 - distance(itemName, line.normalized) /
        Math.max(itemName.length, line.normalized.length);
      if (similarity >= 0.9) {
        candidates.push(toCandidate(item, line, false, similarity));
      }
    }
  }

  return candidates.sort((a, b) => b.score - a.score)[0];
}

function toCandidate(
  item: BaseType,
  line: PreparedLine,
  exact: boolean,
  similarity: number,
): Candidate {
  const namespaceWeight = item.namespace === "UNIQUE"
    ? 500
    : item.namespace === "GEM"
      ? 360
      : item.craftable?.category === "Currency"
        ? 340
        : 300;
  const exactWeight = exact ? 120 : 40;
  return {
    item,
    line,
    exact,
    similarity,
    score: namespaceWeight + exactWeight + similarity * 50 + line.y * 12,
  };
}

function selectTooltipLines(lines: PreparedLine[], title: PreparedLine): PreparedLine[] {
  const titleCenter = centerX(title);
  const related = lines.filter((line) => {
    if (line.y > title.y + title.height + 0.09) return false;
    const horizontalOverlap =
      line.x <= title.x + title.width + 0.08 &&
      line.x + line.width >= title.x - 0.08;
    return Math.abs(centerX(line) - titleCenter) <= 0.18 || horizontalOverlap;
  });
  const titleIndex = related.findIndex((line) => line.sourceIndex === title.sourceIndex);
  if (titleIndex < 0) return [title];

  let start = titleIndex;
  let end = titleIndex;
  while (start > 0 && verticalGap(related[start - 1], related[start]) <= 0.05) {
    start -= 1;
  }
  while (end < related.length - 1 && verticalGap(related[end], related[end + 1]) <= 0.05) {
    end += 1;
  }
  return related.slice(start, end + 1);
}

function resolveIdentity(candidate: Candidate, tooltip: PreparedLine[]) {
  const item = candidate.item;
  if (item.namespace === "UNIQUE") {
    return {
      rarity: "Unique" as const,
      itemName: item.refName,
      baseType: item.unique?.base,
    };
  }
  if (item.namespace === "GEM") {
    return { rarity: "Gem" as const, itemName: item.refName, baseType: undefined };
  }
  if (item.craftable?.category === "Currency") {
    return { rarity: "Currency" as const, itemName: item.refName, baseType: undefined };
  }

  if (!candidate.exact) {
    return {
      rarity: "Magic" as const,
      itemName: candidate.line.text,
      baseType: item.refName,
    };
  }

  const baseIndex = tooltip.findIndex(
    (line) => line.sourceIndex === candidate.line.sourceIndex,
  );
  const possibleRareName = baseIndex > 0 ? tooltip[baseIndex - 1] : undefined;
  if (
    possibleRareName &&
    verticalGap(possibleRareName, tooltip[baseIndex]) <= 0.035 &&
    isPotentialRareName(possibleRareName.text)
  ) {
    return {
      rarity: "Rare" as const,
      itemName: possibleRareName.text,
      baseType: item.refName,
    };
  }

  return { rarity: "Normal" as const, itemName: item.refName, baseType: undefined };
}

function findHeaderEndIndex(
  identity: ReturnType<typeof resolveIdentity>,
  tooltip: PreparedLine[],
  candidateLine: PreparedLine,
) {
  const names = new Set(
    [identity.itemName, identity.baseType].filter(Boolean).map((name) => normalizeForMatch(name!)),
  );
  let headerEnd = tooltip.findIndex((line) => line.sourceIndex === candidateLine.sourceIndex);
  tooltip.forEach((line, index) => {
    if (names.has(line.normalized) && index <= headerEnd + 2) headerEnd = Math.max(headerEnd, index);
  });
  return Math.max(headerEnd, 0);
}

function shouldKeepTooltipLine(
  line: PreparedLine,
  identity: ReturnType<typeof resolveIdentity>,
) {
  if (INSTRUCTION_LINE.test(line.text)) return false;
  if (line.text.startsWith("Item Class:") || line.text.startsWith("Rarity:")) return false;
  if (isItemTypeLabel(line.text)) return false;
  if (identity.baseType && line.normalized === normalizeForMatch(identity.baseType)) return false;
  if (line.normalized === normalizeForMatch(identity.itemName)) return false;
  return true;
}

function classifySections(lines: PreparedLine[], item: BaseType) {
  const properties: string[] = [];
  const requirements: string[] = [];
  const sockets: string[] = [];
  const levels: string[] = [];
  const enchants: string[] = [];
  const modifiers: string[] = [];
  const flags: string[] = [];

  for (const line of lines) {
    const text = line.text;
    if (PROPERTY_PREFIXES.some((prefix) => text.startsWith(prefix))) {
      properties.push(text);
    } else if (text.startsWith("Requires:")) {
      requirements.push(text);
    } else if (text.startsWith("Sockets:")) {
      sockets.push(text);
    } else if (text.startsWith("Item Level:") || text.startsWith("Talisman Tier:")) {
      levels.push(text);
    } else if (FLAG_LINES.has(text)) {
      flags.push(text);
    } else if (item.craftable?.category !== "Currency" && item.namespace !== "GEM") {
      const typedModifier = markRecognizableModifierType(text, item);
      if (/\(enchant\)$/i.test(typedModifier)) {
        enchants.push(typedModifier);
      } else {
        modifiers.push(typedModifier);
      }
    }
  }

  return [properties, requirements, sockets, levels, enchants, modifiers, flags].filter(
    (section) => section.length,
  );
}

function markRecognizableModifierType(text: string, item: BaseType) {
  const isAmuletAllocation =
    item.craftable?.category === "Amulet" && /^Allocates\s+/i.test(text);
  if (isAmuletAllocation && !/\(enchant\)$/i.test(text)) {
    return `${text} (enchant)`;
  }
  return text;
}

function isPotentialRareName(text: string) {
  return !(
    PROPERTY_PREFIXES.some((prefix) => text.startsWith(prefix)) ||
    text.startsWith("Requires:") ||
    text.startsWith("Item Level:") ||
    text.startsWith("Sockets:") ||
    isItemTypeLabel(text) ||
    FLAG_LINES.has(text) ||
    INSTRUCTION_LINE.test(text)
  );
}

function normalizeVisibleText(value: string) {
  let text = value
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/^ltem\b/i, "Item")
    .replace(/\s+/g, " ")
    .trim();

  const labels = [
    "Quality",
    "Physical Damage",
    "Elemental Damage",
    "Chaos Damage",
    "Critical Hit Chance",
    "Attacks per Second",
    "Reload Time",
    "Armour",
    "Evasion Rating",
    "Energy Shield",
    "Runic Ward",
    "Block Chance",
    "Spirit",
    "Stack Size",
    "Map Tier",
    "Waystone Tier",
    "Level",
    "Requires",
    "Item Level",
    "Talisman Tier",
    "Sockets",
    "Grants Skill",
  ];
  for (const label of labels) {
    const prefix = `${label}:`;
    if (text.toLocaleLowerCase("en-US").startsWith(prefix.toLocaleLowerCase("en-US"))) {
      text = prefix + text.slice(prefix.length);
      break;
    }
  }

  text = text
    .replace(/\bLEVEL\b/g, "Level")
    .replace(/\bOFALL\b/gi, "OF ALL")
    .replace(/\bSTR\b/g, "Str")
    .replace(/\bDEX\b/g, "Dex")
    .replace(/\bINT\b/g, "Int")
    .replace(/\((AUGMENTED|RUNE|ADDED RUNE|DESECRATED|FRACTURED|IMPLICIT|ENCHANT|CRAFTED|UNSCALABLE VALUE)\)/g,
      (match) => match.toLocaleLowerCase("en-US"));

  const canonicalFlag = Array.from(FLAG_LINES).find(
    (flag) => flag.toLocaleLowerCase("en-US") === text.toLocaleLowerCase("en-US"),
  );
  return canonicalFlag ?? text;
}

function normalizeForMatch(value: string) {
  return normalizeVisibleText(value)
    .toLocaleLowerCase("en-US")
    .replace(/[^a-z0-9'+-]+/g, " ")
    .trim();
}

function isItemTypeLabel(value: string) {
  const normalized = value.toLocaleLowerCase("en-US");
  return Array.from(ITEM_TYPE_LABELS).some(
    (label) => label.toLocaleLowerCase("en-US") === normalized,
  );
}

function centerX(line: GfnOcrLine) {
  return line.x + line.width / 2;
}

function verticalGap(upper: GfnOcrLine, lower: GfnOcrLine) {
  return Math.max(0, upper.y - (lower.y + lower.height));
}
