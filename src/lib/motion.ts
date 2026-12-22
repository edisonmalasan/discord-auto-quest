/**
 * Whether movement may be shown at all.
 *
 * Every module that animates from code asks here, so a preference for reduced
 * motion (or an environment without a renderer) ends the movement *and* the
 * waiting that goes with it.
 */
export function motionAllowed(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    typeof Element.prototype.animate === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** The CSS `--ease-out` curve, for animations started from code. */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
