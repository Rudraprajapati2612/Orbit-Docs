// Mirrors ContextManager/config.ts once route ceilings and overrides are resolved.
export function allocate(
  window: number,
  cap: number,
  input: number,
  adaptive: boolean,
  margin = adaptive ? Math.ceil(window / 32) : 1024,
) {
  const reserve = adaptive ? Math.min(cap, Math.ceil(window / 8)) : cap;
  const available = window - reserve - margin;
  const left = available - input;
  return {
    reserve,
    margin,
    available,
    left,
    output: left < 0 || available <= 0 ? null : Math.min(cap, reserve + left),
  };
}
export function suffix(previous: string, next: string) {
  if (next.startsWith(previous)) return next.slice(previous.length);
  for (let n = Math.min(12000, previous.length, next.length); n >= 32; n--)
    if (previous.endsWith(next.slice(0, n))) return next.slice(n);
  return next;
}
export const penalty = (tokens: number) =>
  Math.min(18, Math.floor(Math.log2(1 + tokens / 256) * 3));
