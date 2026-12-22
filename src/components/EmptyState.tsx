import type { ReactNode } from 'react';
import { Orb } from './Orb';

/** Nothing to show, why, and what to do about it. */
export function EmptyState({ title, children, action, onAction }: {
  title: string;
  children: ReactNode;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state">
      <Orb mood="empty" level={32} />
      <h2>{title}</h2>
      <p>{children}</p>
      {action && onAction && (
        <button type="button" className="button secondary" onClick={onAction}>{action}</button>
      )}
    </div>
  );
}

/** The same answer wherever a search finds nothing. */
export function NoMatches({ onClear }: { onClear?: () => void }) {
  return (
    <EmptyState title="No matching quests" action="Clear search" onAction={onClear}>
      Try another quest, game, or publisher name.
    </EmptyState>
  );
}
