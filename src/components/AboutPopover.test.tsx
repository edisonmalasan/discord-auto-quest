import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AboutPopover } from './AboutPopover';
import { UpdateProvider } from './UpdateCenter';

const { invoke, listen } = vi.hoisted(() => ({ invoke: vi.fn(), listen: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke }));
vi.mock('@tauri-apps/api/event', () => ({ listen }));

beforeEach(() => {
  invoke.mockReset().mockImplementation(async (command: string) => {
    if (command === 'app_version') return '1.4.0';
    if (command === 'notification_preferences') return { enabled: false, installed: true };
    if (command === 'update_status') return null;
    return undefined;
  });
  listen.mockReset().mockImplementation(async () => () => {});
});

function tree() {
  return (
    <UpdateProvider working={false}>
      <AboutPopover />
    </UpdateProvider>
  );
}

describe('AboutPopover', () => {
  it('opens on trigger click, closes when pressing Escape on document even when focus is inside the popover, and restores focus to About Discord Auto Quest', async () => {
    render(tree());
    const trigger = screen.getByRole('button', { name: 'About Discord Auto Quest' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('About Discord Auto Quest', { selector: 'h2' })).not.toBeInTheDocument();

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const updateButton = await screen.findByRole('button', { name: 'Check for updates' });
    expect(updateButton).toBeInTheDocument();

    updateButton.focus();
    expect(updateButton).toHaveFocus();

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('button', { name: 'Check for updates' })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('closes on outside pointerdown without stealing focus from the outside element', async () => {
    render(
      <div>
        <button type="button" data-testid="outside-button">
          Outside element
        </button>
        <UpdateProvider working={false}>
          <AboutPopover />
        </UpdateProvider>
      </div>,
    );

    const trigger = screen.getByRole('button', { name: 'About Discord Auto Quest' });
    await userEvent.click(trigger);
    expect(await screen.findByRole('button', { name: 'Check for updates' })).toBeInTheDocument();

    const outsideButton = screen.getByTestId('outside-button');
    outsideButton.focus();
    expect(outsideButton).toHaveFocus();

    fireEvent.pointerDown(outsideButton);

    expect(screen.queryByRole('button', { name: 'Check for updates' })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(outsideButton).toHaveFocus();
    expect(trigger).not.toHaveFocus();
  });
});
