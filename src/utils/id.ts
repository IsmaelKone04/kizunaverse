let counter = 0;

/** Lightweight unique id generator (offline, no uuid dependency). */
export function uid(prefix = 'id'): string {
  counter = (counter + 1) % 0xffffff;
  const rand = Math.floor(Math.random() * 0xffffff).toString(36);
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${rand}`;
}
