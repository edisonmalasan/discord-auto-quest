import { useEffect, useRef, useState } from 'react';
import { Colophon } from './Colophon';
import { UpdateSettings } from './UpdateCenter';

export function AboutPopover() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="about" ref={root}>
      <button
        className="about-trigger"
        ref={trigger}
        aria-expanded={open}
        aria-controls="about-content"
        onClick={() => setOpen(!open)}
      >
        About Discord Auto Quest
      </button>
      {open && (
        <div id="about-content" className="about-content">
          <Colophon />
          <UpdateSettings />
        </div>
      )}
    </div>
  );
}
