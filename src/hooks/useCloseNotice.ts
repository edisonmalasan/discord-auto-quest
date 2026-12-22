import { useEffect } from 'react';
import { listen } from '@tauri-apps/api/event';
import { useNotifications } from '../components/Notifications';

const NOTICES = {
  waiting: { title: 'Closing soon', message: 'The window closes when the current action finishes.' },
  updating: { title: 'Update in progress', message: 'Keep the window open until the update finishes.' },
};

/** Say why the window is still open after the user asked to close it. */
export function useCloseNotice() {
  const notify = useNotifications()?.notify;
  useEffect(() => {
    if (!notify) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void listen<keyof typeof NOTICES>('app-close-notice', event => {
      if (!disposed) notify({ ...NOTICES[event.payload], kind: 'info' });
    }).then(stop => { if (disposed) stop(); else unlisten = stop; }).catch(() => {});
    return () => { disposed = true; unlisten?.(); };
  }, [notify]);
}
