import { useEffect, useRef, useState } from 'react';
import { usePresence } from '../hooks/usePresence';
import { Colophon } from './Colophon';
import { UpdateSettings } from './UpdateCenter';

export function AboutPopover() {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const panel = usePresence(open, instant ? 0 : undefined);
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
    <div className="about about-anchor" ref={root}>
      <button
        type="button"
        className="about-trigger util-btn"
        title="Settings & About"
        ref={trigger}
        aria-expanded={open}
        aria-controls="about-content"
        onClick={(event) => {
          setInstant(event.detail === 0);
          setOpen((previous) => !previous);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m9.5 4 .5-2h4l.5 2 3 1.75 2-.55 2 3.5-1.5 1.5v3.6l1.5 1.5-2 3.5-2-.55-3 1.75-.5 2h-4l-.5-2-3-1.75-2 .55-2-3.5L4 13.8v-3.6L2.5 8.7l2-3.5 2 .55z" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
        <span>Settings &amp; About</span>
      </button>
      {panel.mounted && (
        <div
          id="about-content"
          className={`about-content${instant ? ' instant' : ''}`}
          role="dialog"
          aria-label="Settings and About"
          data-leaving={panel.leaving || undefined}
          inert={panel.leaving}
        >
          <Colophon />
          <UpdateSettings />
        </div>
      )}
    </div>
  );
}
