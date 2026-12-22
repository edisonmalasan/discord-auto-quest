import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { EASE_OUT, motionAllowed } from '../lib/motion';

const ORBS = 14;

interface Point { x: number; y: number }

function centre(element: Element): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** One orb's path: thrown outward, then drawn into the destination. */
export function flightPath(from: Point, to: Point, index: number, count: number): Keyframe[] {
  const angle = (index / count) * Math.PI * 2;
  const reach = 46 + (index % 3) * 26;
  const out = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach };
  const bend = { x: (out.x + to.x) / 2 + Math.sin(angle) * 40, y: (out.y + to.y) / 2 + 46 };
  const at = (point: Point, scale: number) => `translate(${point.x}px, ${point.y}px) scale(${scale})`;
  return [
    { transform: at(from, 0.2), opacity: 0, easing: EASE_OUT },
    { transform: at(out, 1), opacity: 1, offset: 0.34, easing: 'ease-in' },
    { transform: at(bend, 0.8), opacity: 1, offset: 0.72, easing: 'ease-out' },
    { transform: at(to, 0.25), opacity: 0.2 },
  ];
}

/**
 * Send orbs from the session to Completed when Discord confirms a completion.
 *
 * `completionId` names the quest that finished; each new one plays once. The
 * ends are found by `data-orb-origin` and `data-orb-target`.
 */
export function OrbFlight({ completionId }: { completionId: string | null }) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current;
    const target = document.querySelector('[data-orb-target]');
    const origin = document.querySelector('[data-orb-origin]') ?? document.querySelector('.btn-global-work');
    if (!completionId || !root || !origin || !target || document.hidden || !motionAllowed()) return;

    const from = centre(origin);
    const to = centre(target);
    origin.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }],
      { duration: 520, easing: EASE_OUT },
    );
    for (let index = 0; index < ORBS; index += 1) {
      const orb = document.createElement('span');
      orb.className = 'flying-orb';
      root.append(orb);
      const flight = orb.animate(flightPath(from, to, index, ORBS), {
        duration: 1150, delay: index * 24, fill: 'both',
      });
      flight.onfinish = flight.oncancel = () => orb.remove();
      if (index === 0) {
        flight.finished.then(() => target.animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
          { duration: 460, easing: EASE_OUT },
        )).catch(() => {});
      }
    }
  }, [completionId]);

  return createPortal(<div className="orb-flight" ref={layer} aria-hidden="true" />, document.body);
}
