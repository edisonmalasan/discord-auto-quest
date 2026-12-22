import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { buildQuestViews } from '../lib/quest-view';
import { makeFeed } from '../test/fixtures/quests';
import { NotificationProvider } from './Notifications';
import { QuestWorkspace } from './QuestWorkspace';
import { UpdateProvider } from './UpdateCenter';

const { invoke, listen } = vi.hoisted(() => ({ invoke: vi.fn(), listen: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke }));
vi.mock('@tauri-apps/api/event', () => ({ listen }));
vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: vi.fn() }));

const base = { installed: true, currentVersion: '1.1.0', version: null, notes: null, progress: null, message: null };
let manual: unknown;
beforeEach(() => {
  listen.mockReset().mockResolvedValue(() => {});
  let calls = 0;
  invoke.mockReset().mockImplementation(async command => {
    if (command === 'check_for_updates') return ++calls === 1 ? { ...base, status: 'up-to-date' } : manual;
    if (command === 'update_status') return { ...base, status: 'up-to-date' };
    if (command === 'notification_preferences') return { enabled: false, installed: true };
    throw Error(`Unexpected command: ${command}`);
  });
});
async function clickUpdates() {
  render(<NotificationProvider><UpdateProvider working={false}><QuestWorkspace views={buildQuestViews(makeFeed(), Date.now())} loading={false} stale={false} controls={null} connection={null} /></UpdateProvider></NotificationProvider>);
  const button = screen.getByRole('button', { name: /Updates/ });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
}
it('reports an up-to-date check', async () => {
  manual = { ...base, status: 'up-to-date' };
  await clickUpdates();
  expect(await screen.findByText('You’re up to date')).toBeInTheDocument();
});
it('reports an available update', async () => {
  manual = { ...base, status: 'available', version: '1.2.0' };
  await clickUpdates();
  expect(await screen.findByText('Update available')).toBeInTheDocument();
  expect(screen.queryByText('You’re up to date')).toBeNull();
});
it('reports a failed check', async () => {
  manual = { status: 'error', message: 'Offline' };
  await clickUpdates();
  expect(await screen.findByText('Update check failed')).toBeInTheDocument();
  expect(screen.getByText('Offline')).toBeInTheDocument();
});
