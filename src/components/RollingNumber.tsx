import { useState } from 'react';

/** A count that rolls up or down when it changes, and is plain text otherwise. */
export function RollingNumber({ value }: { value: number }) {
  const [shown, setShown] = useState({ value, roll: 'none' });
  if (shown.value !== value) setShown({ value, roll: value > shown.value ? 'up' : 'down' });
  return (
    <span className="rolling-number" data-roll={shown.roll} key={shown.value}>
      {shown.value.toLocaleString('en-US')}
    </span>
  );
}
