import { useEffect, useState } from 'react';
import { motionAllowed } from '../lib/motion';

/**
 * Keep something mounted long enough for its exit to be seen.
 *
 * `mounted` says whether to render it, and `leaving` whether it is on its way
 * out. Without motion the two are never apart: closing removes it at once.
 */
export function usePresence(open: boolean, exitMs = 140): { mounted: boolean; leaving: boolean } {
  const [lingering, setLingering] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (wasOpen !== open) {
    setWasOpen(open);
    setLingering(!open && motionAllowed());
  }

  useEffect(() => {
    if (!lingering) return;
    const timer = window.setTimeout(() => setLingering(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [lingering, exitMs]);

  return { mounted: open || lingering, leaving: !open && lingering };
}
