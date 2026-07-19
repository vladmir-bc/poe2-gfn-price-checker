interface GalleryDirectorySettings {
  currentDirectoryV2?: unknown;
  settings?: unknown;
}

export function getGfnGalleryRoot(input: unknown): string | undefined {
  if (!isObject(input)) return undefined;

  const root = validDirectory(input.currentDirectoryV2);
  if (root) return root;

  if (!isObject(input.settings)) return undefined;
  return validDirectory(input.settings.currentDirectoryV2);
}

function isObject(value: unknown): value is GalleryDirectorySettings {
  return typeof value === "object" && value !== null;
}

function validDirectory(value: unknown) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}
