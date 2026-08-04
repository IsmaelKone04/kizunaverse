/**
 * Shared Moti animation presets for a consistent, premium feel.
 *
 * NOTE: these are intentionally NOT annotated with `MotiProps`. Annotating
 * them widens `from`/`animate` to the `ImageStyle | TextStyle | ViewStyle`
 * union and injects `onDidAnimate`, which clashes with `MotiView`'s own
 * intersection-based generic. Plain `as const` literals spread cleanly.
 */

export const fadeInUp = {
  from: { opacity: 0, translateY: 16 },
  animate: { opacity: 1, translateY: 0 },
  transition: { type: 'timing', duration: 360 },
} as const;

export const fadeIn = {
  from: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { type: 'timing', duration: 300 },
} as const;

export const popIn = {
  from: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  transition: { type: 'spring', damping: 14, stiffness: 200 },
} as const;

export const slideInRight = {
  from: { opacity: 0, translateX: 40 },
  animate: { opacity: 1, translateX: 0 },
  transition: { type: 'timing', duration: 320 },
} as const;

/**
 * "Reduce motion" is a system setting, read once at startup by
 * `useReduceMotion` and mirrored here so plain functions can honour it too.
 */
let reduceMotionEnabled = false;

export function setReduceMotion(on: boolean): void {
  reduceMotionEnabled = on;
}

export function reduceMotion(): boolean {
  return reduceMotionEnabled;
}

/** Build a staggered entrance delay for list items. */
export function staggerDelay(index: number, step = 60): { delay: number } {
  return { delay: reduceMotionEnabled ? 0 : index * step };
}
