export const fmt = (n: number | null, digits = 0) =>
  n == null
    ? "Not recorded"
    : n.toLocaleString("en-US", { maximumFractionDigits: digits });
export function request(i: number) {
  const results = i ? 2500 : 0,
    history = i ? 500 + (i - 1) * 3000 : 0;
  return {
    results,
    history,
    input: 2000 + history + results,
    cumulative: (i + 1) * (2500 + i * 1500),
  };
}
export function budget(
  raw: number,
  total: number,
  reserve: number,
  safety: number,
) {
  const capacity = total - reserve - safety;
  if (
    ![raw, total, reserve, safety].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    capacity <= 0
  )
    return null;
  const prune = raw > capacity ? Math.min(6000, raw) : 0;
  const compact = raw - prune > capacity ? Math.min(8000, raw - prune) : 0;
  const final = raw - prune - compact;
  return { capacity, prune, compact, final, input: Math.min(capacity, final) };
}
