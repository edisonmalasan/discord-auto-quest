import { useCallback, useEffect, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import type { QuestCompletion } from '../types/work';

/**
 * Completions Discord confirmed, one at a time and in order.
 *
 * `completion` is the oldest that has not been dismissed. `closeError` explains
 * a refused window close, and ends with the Work session that caused it.
 */
export function useCompletions(working = false) {
  const [completions, setCompletions] = useState<QuestCompletion[]>([]);
  const [closeError, setCloseError] = useState<string | null>(null);
  const dismissCompletion = useCallback(() => setCompletions(waiting => waiting.slice(1)), []);
  useEffect(() => { if (!working) setCloseError(null); }, [working]);
  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;
    const seen = new Set<string>();
    void listen<QuestCompletion>('quest-completed', event => {
      if (!disposed && !seen.has(event.payload.questId)) {
        seen.add(event.payload.questId);
        setCompletions(waiting => [...waiting, event.payload]);
      }
    }).then(stop => { if (disposed) stop(); else unlisten = stop; }).catch(() => {});
    return () => { disposed = true; unlisten?.(); };
  }, []);
  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void listen<string>('app-close-error', event => {
      if (!disposed) setCloseError(event.payload);
    }).then(stop => { if (disposed) stop(); else unlisten = stop; }).catch(() => {});
    return () => { disposed = true; unlisten?.(); };
  }, []);
  return { completion: completions[0] ?? null, closeError, dismissCompletion };
}
