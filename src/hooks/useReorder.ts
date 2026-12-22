import { useLayoutEffect, useRef, type RefObject } from 'react';
import { EASE_OUT, motionAllowed } from '../lib/motion';

interface Snapshot {
  width: number;
  order: string;
  places: Map<string, { x: number; y: number }>;
}

/**
 * Glide a container's children to their new places when their order changes.
 *
 * `ids` names the children in the order they are rendered. Only a change of
 * order or membership moves anything: resizing, scrolling and live progress
 * updates never do.
 */
export function useReorder(container: RefObject<HTMLElement | null>, ids: string[]) {
  const last = useRef<Snapshot | null>(null);
  const order = ids.join('\n');

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const children = Array.from(root.children) as HTMLElement[];
    const places = new Map(
      children.map((child, index) => [ids[index], { x: child.offsetLeft, y: child.offsetTop }]),
    );
    const before = last.current;
    last.current = { width: root.clientWidth, order, places };
    if (!before || before.order === order || before.width !== root.clientWidth || !motionAllowed()) return;

    children.forEach((child, index) => {
      const from = before.places.get(ids[index]);
      const to = places.get(ids[index])!;
      if (!from) {
        child.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      } else if (from.x !== to.x || from.y !== to.y) {
        child.animate(
          [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: 'none' }],
          { duration: 420, easing: EASE_OUT },
        );
      }
    });
  });
}
