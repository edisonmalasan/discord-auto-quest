import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

interface TooltipState {
  label: string;
  x: number;
  y: number;
  instant: boolean;
}

interface TooltipApi {
  show: (target: HTMLElement, label: string) => void;
  hide: () => void;
}

const TooltipContext = createContext<TooltipApi | null>(null);

const INITIAL_DELAY_MS = 340;
const WARM_WINDOW_MS = 260;

/** Shared toolbar tooltip with initial delay and instant sibling handoff. */
export function TooltipProvider({ children }: { children: ReactNode }) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const openTimer = useRef<number | null>(null);
  const coolTimer = useRef<number | null>(null);
  const warm = useRef(false);

  const clearTimers = useCallback(() => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (coolTimer.current !== null) {
      window.clearTimeout(coolTimer.current);
      coolTimer.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const show = useCallback(
    (target: HTMLElement, label: string) => {
      clearTimers();
      const reveal = () => {
        const rect = target.getBoundingClientRect();
        const instant = warm.current;
        warm.current = true;
        setTooltip({
          label,
          x: rect.left + rect.width / 2,
          y: rect.bottom + 8,
          instant,
        });
      };
      if (warm.current) {
        reveal();
      } else {
        openTimer.current = window.setTimeout(reveal, INITIAL_DELAY_MS);
      }
    },
    [clearTimers],
  );

  const hide = useCallback(() => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    setTooltip(null);
    if (coolTimer.current !== null) window.clearTimeout(coolTimer.current);
    coolTimer.current = window.setTimeout(() => {
      warm.current = false;
      coolTimer.current = null;
    }, WARM_WINDOW_MS);
  }, []);

  return (
    <TooltipContext value={{ show, hide }}>
      {children}
      <div
        className={`smart-tooltip${tooltip ? ' visible' : ''}`}
        role="tooltip"
        aria-hidden={!tooltip}
        data-instant={tooltip?.instant ? 'true' : 'false'}
        style={tooltip ? { left: `${tooltip.x}px`, top: `${tooltip.y}px` } : undefined}
      >
        {tooltip?.label ?? ''}
      </div>
    </TooltipContext>
  );
}

export function useTooltip(label: string) {
  const api = useContext(TooltipContext);
  return {
    onMouseEnter: (event: React.MouseEvent<HTMLElement>) => api?.show(event.currentTarget, label),
    onMouseLeave: () => api?.hide(),
    onPointerDown: () => api?.hide(),
    onBlur: () => api?.hide(),
  };
}
