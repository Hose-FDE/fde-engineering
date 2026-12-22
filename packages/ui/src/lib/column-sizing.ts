export const DEFAULT_MIN_COLUMN_SIZE = 100;
export const DEFAULT_MAX_COLUMN_SIZE = 600;

export function clampColumnSize(
  size: number,
  minSize = DEFAULT_MIN_COLUMN_SIZE,
  maxSize = DEFAULT_MAX_COLUMN_SIZE,
): number {
  return Math.max(minSize, Math.min(maxSize, size));
}

export function parseColumnSizes(
  raw: string,
  minSize = DEFAULT_MIN_COLUMN_SIZE,
  maxSize = DEFAULT_MAX_COLUMN_SIZE,
): Record<string, number> {
  const candidate: unknown = JSON.parse(raw);
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return {};
  return Object.fromEntries(
    Object.entries(candidate).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" &&
        Number.isFinite(entry[1]) &&
        entry[1] >= minSize &&
        entry[1] <= maxSize,
    ),
  );
}
