/** Clamp a number into [min, max]. */
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** Format milliseconds remaining as a whole-second string. */
export function formatSeconds(ms: number): string {
  return String(Math.max(0, Math.ceil(ms / 1000)));
}

/** Ordinal rank label in French: 1er, 2e, 3e... */
export function rankLabel(rank: number): string {
  return rank === 1 ? '1er' : `${rank}e`;
}

export function pingQuality(ping: number): 'good' | 'ok' | 'bad' {
  if (ping <= 0) return 'ok';
  if (ping < 80) return 'good';
  if (ping < 200) return 'ok';
  return 'bad';
}

/** Truncate a name for display. */
export function shortName(name: string, max = 14): string {
  const t = name.trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}
