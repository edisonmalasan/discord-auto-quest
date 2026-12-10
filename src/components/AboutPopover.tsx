import { useEffect, useRef, useState } from 'react';
import { Colophon } from './Colophon';
import { UpdateSettings } from './UpdateCenter';

export function AboutPopover() {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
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
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
        <span>Settings &amp; About</span>
      </button>
      {open && (
        <div
          id="about-content"
          className={`about-content${instant ? ' instant' : ''}`}
          role="dialog"
          aria-label="Settings and About"
        >
          <Colophon />
          <UpdateSettings />
        </div>
      )}
    </div>
  );
}
