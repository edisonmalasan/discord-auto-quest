import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePresence } from '../hooks/usePresence';
import { motionAllowed } from '../lib/motion';
import { useTooltip } from './SmartTooltip';

interface NoticeInput { title: string; message: string; kind?: 'info' | 'success' | 'error' | 'completed'; key?: string }
interface Notice extends NoticeInput { id: number; at: number; unread: boolean }
/** How many corner messages may be up together. Older ones stay in the panel. */
const TOAST_LIMIT = 3;
const TOAST_MS = 5000;
const TOAST_EXIT_MS = 200;
/** `dismiss` and `read` act on one notice, or on all of them without an id. */
const Context = createContext<{items: Notice[]; toasts: Notice[]; notify: (notice: NoticeInput) => void; dismiss: (id?: number) => void; read: (id?: number) => void} | null>(null);
export const useNotifications = () => useContext(Context);

export function NotificationProvider({children}: {children: ReactNode}) {
  const [items, setItems] = useState<Notice[]>([]), [toasts, setToasts] = useState<Notice[]>([]);
  const sequence = useRef(0), seen = useRef(new Set<string>());
  const notify = useCallback((input: NoticeInput) => {
    if (input.key && seen.current.has(input.key)) return;
    if (input.key) seen.current.add(input.key);
    const notice = {...input, id: ++sequence.current, at: Date.now(), unread: true};
    setItems(previous => [notice, ...previous].slice(0, 50));
    setToasts(previous => [...previous, notice].slice(-TOAST_LIMIT));
  }, []);
  const dismiss = useCallback((id?: number) => setToasts(previous => id === undefined ? [] : previous.filter(item => item.id !== id)), []);
  const read = useCallback((id?: number) => setItems(previous => previous.map(item => id === undefined || item.id === id ? {...item, unread: false} : item)), []);
  return <Context value={{items, toasts, notify, dismiss, read}}>{children}</Context>;
}

function NoticeIcon({kind}: {kind?: NoticeInput['kind']}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      {kind === 'success' || kind === 'completed' ? <path d="m8 12.5 2.5 2.5 5.5-5.5" /> : <><path d="M12 11v5" /><path d="M12 8h.01" /></>}
    </svg>
  );
}

/** One corner message. It keeps its own time, and stops the clock while held. */
function Toast({notice, onDismiss, onCompleted, onClose}: {notice: Notice; onDismiss: (id: number) => void; onCompleted: () => void; onClose: () => void}) {
  const [held, setHeld] = useState(false), [leaving, setLeaving] = useState(false);
  const remaining = useRef(TOAST_MS);
  const leave = useCallback(() => { if (motionAllowed()) setLeaving(true); else onDismiss(notice.id); }, [notice.id, onDismiss]);
  useEffect(() => {
    if (held || leaving) return;
    const started = Date.now(), timer = window.setTimeout(leave, remaining.current);
    return () => { window.clearTimeout(timer); remaining.current = Math.max(0, remaining.current - (Date.now() - started)); };
  }, [held, leaving, leave]);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => onDismiss(notice.id), TOAST_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, notice.id, onDismiss]);
  return <div className="toast-slot" data-leaving={leaving || undefined}>
    <div className="notification-toast" data-kind={notice.kind ?? 'info'} data-held={held || undefined} role={notice.kind === 'error' ? 'alert' : 'status'} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false); }}>
      <span className={`notification-icon ${notice.kind ?? 'info'}`}><NoticeIcon kind={notice.kind}/></span>
      <div>
        <strong>{notice.title}</strong>
        <p>{notice.message}</p>
        {notice.kind === 'completed' && <button type="button" onClick={() => { onCompleted(); leave(); }}>View completed</button>}
      </div>
      <button type="button" aria-label="Dismiss notification" onClick={() => { leave(); onClose(); }}>×</button>
      <span className="toast-clock" style={{animationDuration: `${TOAST_MS}ms`}} aria-hidden="true" />
    </div>
  </div>;
}

export function NotificationCenter({onCompleted}: {onCompleted: () => void}) {
  const notices = useNotifications();
  const bellTooltip = useTooltip('Notifications');
  const [open, setOpen] = useState(false), [expanded, setExpanded] = useState<number | null>(null);
  const panel = usePresence(open);
  const root = useRef<HTMLDivElement>(null), bell = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); bell.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  if (!notices) return null;
  const count = notices.items.filter(item => item.unread).length;
  return <div className="notification-center" ref={root}>
    <button
      type="button"
      className="notification-bell icon-circle-btn"
      ref={bell}
      aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
      aria-expanded={open}
      aria-controls="notification-panel"
      {...bellTooltip}
      onClick={() => { setOpen(!open); notices.dismiss(); }}
    >
      <svg className={count ? 'bell-ringing' : undefined} key={notices.items[0]?.id ?? 0} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10.3 21a2 2 0 0 0 3.4 0" />
      </svg>
      {count > 0 && <span className="notification-count bell-badge" aria-hidden="true">{count > 9 ? '9+' : count}</span>}
    </button>
    {panel.mounted && <section className="notification-panel" data-leaving={panel.leaving || undefined} inert={panel.leaving} id="notification-panel" aria-label="Notifications">
      <header>
        <h2>Notifications</h2>
        <button type="button" onClick={() => notices.read()} disabled={!count}>Mark all read</button>
        <button type="button" aria-label="Close notifications" onClick={() => { setOpen(false); bell.current?.focus(); }}>×</button>
      </header>
      <div className="notification-list">{notices.items.length ? notices.items.map(item => <article className="notification-item" key={item.id}>
        <button type="button" className="notification-row" aria-label={`${item.title}. ${item.message}`} aria-expanded={expanded === item.id} onClick={() => { setExpanded(expanded === item.id ? null : item.id); notices.read(item.id); }}>
          <span className={`notification-icon ${item.kind ?? 'info'}`}><NoticeIcon kind={item.kind}/></span>
          <span>
            <strong>{item.title}</strong>
            <span className="notification-preview">{item.message}</span>
            <time dateTime={new Date(item.at).toISOString()}>{new Date(item.at).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</time>
          </span>
          {item.unread && <i className="notification-unread" aria-label="Unread"/>}
        </button>
        {expanded === item.id && <div className="notification-detail"><p>{item.message}</p>{item.kind === 'completed' && <button type="button" className="button secondary" onClick={() => { onCompleted(); setOpen(false); }}>View completed</button>}</div>}
      </article>) : <p className="notification-empty">You’re all caught up.</p>}</div>
      <footer>Notifications from this app session</footer>
    </section>}
    {createPortal(
      <div className="toast-stack">
        {notices.toasts.map(notice => <Toast key={notice.id} notice={notice} onDismiss={notices.dismiss} onCompleted={onCompleted} onClose={() => bell.current?.focus()} />)}
      </div>,
      document.body,
    )}
  </div>;
}
