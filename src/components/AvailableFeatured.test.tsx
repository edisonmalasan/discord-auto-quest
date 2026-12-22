import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AvailableFeatured } from './AvailableFeatured';
import { EnrollmentProvider } from './Enrollment';
import { buildQuestViews } from '../lib/quest-view';
import { makeFeed, makeQuest } from '../test/fixtures/quests';

vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: vi.fn() }));

const now = Date.parse('2026-10-23T00:00:00Z');

describe('AvailableFeatured', () => {
  it('renders up to three featured offers, updates slide selection via dots and arrows, and triggers enrollment review', async () => {
    const cards = buildQuestViews(
      makeFeed({
        available: [
          makeQuest({ id: 'q1', name: 'First Offer', gameTitle: 'Alpha', publisher: 'Studio A', rewardOrbs: 700, banner: 'quests/a.jpg' }),
          makeQuest({ id: 'q2', name: 'Second Offer', gameTitle: 'Beta', publisher: 'Studio B', rewardOrbs: 500, banner: 'quests/b.jpg' }),
          makeQuest({ id: 'q3', name: 'Third Offer', gameTitle: 'Gamma', publisher: 'Studio C', rewardOrbs: 200, banner: 'quests/c.jpg' }),
          makeQuest({ id: 'q4', name: 'Fourth Offer', gameTitle: 'Delta', publisher: 'Studio D', rewardOrbs: 100 }),
        ],
      }),
      now,
    ).available;

    const run = vi.fn().mockResolvedValue({
      status: 'review',
      id: 'q2',
      name: 'Second Offer',
      reward: '500 Orbs',
      expiresAt: '2099-10-25T00:00:00Z',
      requirements: [{ kind: 'PLAY_ON_DESKTOP', target: 900 }],
      revision: 'rev-1',
    });
    const onSlideChange = vi.fn();

    render(
      <EnrollmentProvider run={run} refresh={vi.fn()} disabled={false} onActiveChange={vi.fn()}>
        <AvailableFeatured cards={cards} stale={false} onSlideChange={onSlideChange} />
      </EnrollmentProvider>,
    );

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(onSlideChange).toHaveBeenLastCalledWith(0);

    await userEvent.click(screen.getByRole('button', { name: 'Next offer' }));
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(onSlideChange).toHaveBeenLastCalledWith(1);

    await userEvent.click(screen.getByRole('button', { name: 'Previous offer' }));
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(tabs[1]);
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');

    const activeAcceptButtons = screen.getAllByRole('button', { name: 'Accept quest', hidden: true });
    await userEvent.click(activeAcceptButtons[1]);
    expect(run).toHaveBeenCalledWith('q2');
  });

  it('hides pagination controls when only one offer is available', () => {
    const cards = buildQuestViews(
      makeFeed({ available: [makeQuest({ id: 'solo', name: 'Solo Offer', gameTitle: 'Solo Game' })] }),
      now,
    ).available;
    render(<AvailableFeatured cards={cards} stale={false} />);
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next offer' })).not.toBeInTheDocument();
  });

  it('supports horizontal pointer drag to advance slides', () => {
    const cards = buildQuestViews(
      makeFeed({
        available: [
          makeQuest({ id: 'q1', name: 'First Offer', gameTitle: 'Alpha' }),
          makeQuest({ id: 'q2', name: 'Second Offer', gameTitle: 'Beta' }),
        ],
      }),
      now,
    ).available;

    const { container } = render(<AvailableFeatured cards={cards} stale={false} />);
    const viewport = container.querySelector('.featured-viewport') as HTMLElement;
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 600 });

    fireEvent.pointerDown(viewport, { button: 0, clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(viewport, { clientX: 120, pointerId: 1 });
    fireEvent.pointerUp(viewport, { pointerId: 1 });

    const tabs = screen.getAllByRole('tab');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
  });
});

describe('AvailableFeatured release', () => {
  it('does not fling to the next slide when the pointer rests before release', () => {
    const cards = buildQuestViews(makeFeed({ available: [makeQuest({ id: 'q1', name: 'First' }), makeQuest({ id: 'q2', name: 'Second' })] }), now).available;
    const { container } = render(<AvailableFeatured cards={cards} stale={false} />);
    const viewport = container.querySelector('.featured-viewport') as HTMLElement;
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 600 });
    let t = 1000; const clock = vi.spyOn(performance, 'now').mockImplementation(() => t);
    try {
      fireEvent.pointerDown(viewport, { button: 0, clientX: 500, pointerId: 1 });
      t += 10; fireEvent.pointerMove(viewport, { clientX: 400, pointerId: 1 });
      t += 300; fireEvent.pointerUp(viewport, { pointerId: 1 });
    } finally { clock.mockRestore(); }
    expect(screen.getAllByRole('tab')[0]).toHaveAttribute('aria-selected', 'true');
  });
});
