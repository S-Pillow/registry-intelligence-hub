/**
 * Worked-example select options for Adjusted V2 overview (VI-02 / VI-02-M).
 * Prefer .hub and the current selection, then up to 80 other estimated rows.
 */
export function buildWorkedExampleOptions<
  T extends { stringLabel: string; estimatedDum: unknown },
>(strings: T[], workedLabel: string): T[] {
  const preferredOrder = ["hub", workedLabel].filter(
    (label, index, all) => Boolean(label) && all.indexOf(label) === index,
  );
  const preferred = new Set(preferredOrder);
  const byLabel = new Map(strings.map((row) => [row.stringLabel, row] as const));
  const head = preferredOrder
    .map((label) => byLabel.get(label))
    .filter((row): row is T => row != null);
  const rest = strings
    .filter((row) => row.estimatedDum != null && !preferred.has(row.stringLabel))
    .slice(0, 80);
  return [...head, ...rest];
}
