import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { buildQuestViews } from '../lib/quest-view';
import { makeFeed, makeQuest } from '../test/fixtures/quests';
import { stoppedWork } from '../types/work';
import { SessionStage } from './SessionStage';

const now = Date.parse('2026-10-23T00:00:00Z');
const taskOf = (value: number) => [{ kind: 'PLAY_ON_DESKTOP', value, target: 900, unit: 'seconds' as const, platform: 'Desktop' }];
const cards = (...quests: ReturnType<typeof makeQuest>[]) => buildQuestViews(makeFeed({ claimed: quests }), now).ongoing;

it('says how many quests are ready while stopped', () => {
  const ready = cards(makeQuest({ id: 'a', state: 'claimed', selectedTaskKind: 'PLAY_ON_DESKTOP' }), makeQuest({ id: 'b', state: 'claimed', selectedTaskKind: 'PLAY_ON_DESKTOP' }));
  render(<SessionStage cards={ready} work={{ ...stoppedWork(), pendingQuestIds: ['a', 'b'] }} stale={false} onBrowseAvailable={vi.fn()} />);
  expect(screen.getByRole('status')).toHaveTextContent('2 quests ready');
});
it('offers Browse Available while waiting', () => {
  const browse = vi.fn();
  render(<SessionStage cards={[]} work={{ ...stoppedWork(), phase: 'waiting' }} stale={false} onBrowseAvailable={browse} />);
  fireEvent.click(screen.getByRole('button', { name: 'Browse Available' }));
  expect(browse).toHaveBeenCalledOnce();
});
it('waits for Discord to confirm once the target is reached', () => {
  const done = cards(makeQuest({ id: 'a', state: 'claimed', taskDetails: taskOf(900) }));
  render(<SessionStage cards={done} work={{ ...stoppedWork(), phase: 'working', activeQuestId: 'a', activeTaskKind: 'PLAY_ON_DESKTOP' }} stale={false} onBrowseAvailable={vi.fn()} />);
  expect(screen.getByText('Waiting for Discord to confirm completion')).toBeInTheDocument();
});
