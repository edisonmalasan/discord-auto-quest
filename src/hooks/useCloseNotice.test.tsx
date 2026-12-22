import { act, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NotificationCenter, NotificationProvider } from '../components/Notifications';
import { useCloseNotice } from './useCloseNotice';

const { listen } = vi.hoisted(() => ({ listen: vi.fn() }));
vi.mock('@tauri-apps/api/event', () => ({ listen }));

function Host() { useCloseNotice(); return <NotificationCenter onCompleted={() => {}} />; }

it.each([
  ['waiting', 'Closing soon'],
  ['updating', 'Update in progress'],
])('explains a %s close', async (payload, title) => {
  let send: (event: { payload: string }) => void = () => {};
  listen.mockReset().mockImplementation(async (_name, handler) => { send = handler; return () => {}; });
  render(<NotificationProvider><Host /></NotificationProvider>);
  await act(async () => {});
  expect(listen).toHaveBeenCalledWith('app-close-notice', expect.any(Function));
  act(() => send({ payload }));
  expect(screen.getByText(title)).toBeInTheDocument();
});
