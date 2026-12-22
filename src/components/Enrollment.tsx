import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { openQuestInDiscord } from '../lib/quest-actions';
import { toAppError } from '../lib/ipc';
import { duration, taskLabel } from '../lib/quests';
import type { OfferReview, EnrollmentRun, DesktopSelectionRun, EnrollmentResult } from '../types/enrollment';
import { useNotifications } from './Notifications';

const Context = createContext<{
  review: (id: string) => void;
  disabled: boolean;
  selectDesktop?: DesktopSelectionRun;
  activeQuestId?: string | null;
  continuousWork: boolean;
} | null>(null);
export const useEnrollment = () => useContext(Context);

export function EnrollmentProvider({
  run,
  refresh,
  disabled,
  onActiveChange,
  children,
  continuousWork = false,
  selectDesktop,
  activeQuestId,
}: {
  run: EnrollmentRun;
  refresh: () => void;
  disabled: boolean;
  onActiveChange: (active: boolean) => void;
  children: ReactNode;
  continuousWork?: boolean;
  selectDesktop?: DesktopSelectionRun;
  activeQuestId?: string | null;
}) {
  const notifications = useNotifications();
  const [id, setId] = useState<string | null>(null);
  const [offer, setOffer] = useState<OfferReview | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const reviewGen = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const origin = useRef<HTMLElement | null>(null);

  function acceptedNotice(result: Extract<EnrollmentResult, { status: 'accepted' }>) {
    return (
      result.message ??
      (result.desktopSelection === 'unconfirmed'
        ? 'Quest accepted, but Desktop selection is unconfirmed. Find it in Ongoing to choose Desktop or continue in Discord.'
        : 'Discord confirmed acceptance. Find the quest in Ongoing.')
    );
  }

  useEffect(() => {
    const element = dialog.current;
    if (id && element) {
      if (!element.open) {
        // The dialog is centred, so growing from the button that opened it only
        // needs that button's distance from the middle of the window.
        const from = origin.current?.getBoundingClientRect();
        if (from?.width) {
          const x = from.left + from.width / 2 - window.innerWidth / 2;
          const y = from.top + from.height / 2 - window.innerHeight / 2;
          element.style.transformOrigin = `calc(50% + ${x}px) calc(50% + ${y}px)`;
        }
        if (element.showModal) element.showModal();
        else element.setAttribute('open', '');
      }
      if (!busy.current) cancel.current?.focus();
    } else {
      element?.close?.();
    }
  }, [id, pending]);

  useEffect(() => {
    onActiveChange(id !== null);
    return () => onActiveChange(false);
  }, [id, onActiveChange]);

  useEffect(() => {
    if (!id && notice) document.getElementById('view-title')?.focus();
  }, [id, notice]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (notice && notifications) {
      notifications.notify({ title: 'Quest accepted', message: notice, kind: 'success' });
      setNotice('');
    }
  }, [notice, notifications?.notify]);

  function close() {
    if (busy.current) return;
    reviewGen.current += 1;
    dialog.current?.close?.();
    setId(null);
    setOffer(null);
    setError(null);
    setPending(false);
    if (origin.current?.isConnected) origin.current.focus();
    else document.getElementById('view-title')?.focus();
  }

  async function review(questId: string) {
    if (disabled || busy.current || id) return;
    const gen = ++reviewGen.current;
    origin.current = document.activeElement as HTMLElement;
    setId(questId);
    setOffer(null);
    setError(null);
    setNotice('');
    setPending(true);
    try {
      const result = await run(questId);
      if (gen !== reviewGen.current) return;
      if (result.status === 'review') setOffer(result);
      else if (result.status === 'accepted') {
        setNotice(acceptedNotice(result));
        setId(null);
        refresh();
      } else {
        setError(result.message);
      }
    } catch (failure) {
      if (gen !== reviewGen.current) return;
      setError(toAppError(failure).message);
    } finally {
      if (gen === reviewGen.current) setPending(false);
    }
  }

  async function confirm() {
    if (!offer || disabled || busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await run(offer.id, offer.revision);
      refresh();
      if (result.status === 'accepted') {
        setNotice(acceptedNotice(result));
        setId(null);
      } else {
        setOffer(null);
        setError(result.status === 'review' ? 'Review this offer again.' : result.message);
      }
    } catch (failure) {
      setOffer(null);
      setError(toAppError(failure).message);
      refresh();
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function handoff() {
    if (!id) return;
    try {
      const { instruction } = await openQuestInDiscord(id);
      if (instruction) notifications?.notify({ title: 'Quest message', message: instruction });
    } catch (failure) {
      setError(toAppError(failure).message);
    }
  }

  return (
    <Context value={{ review, disabled: disabled || pending || id !== null, selectDesktop, activeQuestId, continuousWork }}>
      {children}
      {notice && !notifications && <p className="acceptance-notice" role="status">{notice}</p>}
      {id && (
        <dialog
          ref={dialog}
          className="acceptance-dialog"
          aria-modal="true"
          aria-labelledby="accept-title"
          aria-describedby="accept-description"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              close();
            }
          }}
        >
          <div className="modal-head">
            <button
              type="button"
              className="modal-close-x"
              aria-label="Close dialog"
              disabled={pending && Boolean(offer)}
              onClick={close}
            >
              ×
            </button>
            <h2 id="accept-title">{offer ? `Accept ${offer.name}?` : 'Review quest'}</h2>
            <p id="accept-description">
              {continuousWork
                ? 'Continuous Work is on. Accepting this quest adds it to the active queue; it may start automatically when its turn arrives.'
                : 'Acceptance adds this quest to your Discord account. Work starts only when you choose Work my quests.'}
            </p>
          </div>

          {pending && (
            <p className="acceptance-status" role="status">
              {offer ? 'Waiting for Discord to confirm…' : 'Reading the current offer…'}
            </p>
          )}

          {offer && (
            <div className="acceptance-meta modal-band">
              <div className="acceptance-meta-row meta-row">
                <span className="acceptance-meta-label meta-label">Reward</span>
                <span className="acceptance-reward meta-val-strong">{offer.reward}</span>
              </div>
              {offer.platform === 'desktop' && (
                <div className="acceptance-meta-row meta-row">
                  <span className="acceptance-meta-label meta-label">Platform</span>
                  <span>
                    <strong>Desktop</strong>
                    {offer.requiresDesktopSelection && ' — selected after Discord confirms acceptance.'}
                  </span>
                </div>
              )}
              <div className="acceptance-meta-row meta-row">
                <span className="acceptance-meta-label meta-label">Ends</span>
                <span className="tabular">{new Date(offer.expiresAt).toLocaleString()}</span>
              </div>
              <div className="acceptance-tasks modal-tasks">
                {offer.requirements.length > 1 ? <p>Choose one task:</p> : <p>Requirement</p>}
                <ul>
                  {offer.requirements.map((task) => (
                    <li key={task.kind}>
                      {taskLabel(task.kind)} for {duration(task.target)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {offer && (
            <p className="acceptance-note modal-note">
              Only accept if you meet the offer requirements. Review full offer details in Discord if you are unsure.
            </p>
          )}

          {error && <p className="acceptance-alert" role="alert">{error}</p>}
          {/* The review itself makes the controller busy, which is not a lost connection. */}
          {disabled && !pending && <p className="acceptance-alert" role="status">Reconnect to Discord before confirming.</p>}

          <div className="acceptance-buttons modal-foot">
            <div className="modal-foot-actions">
              <button
                ref={cancel}
                type="button"
                className="button secondary btn-modal sec"
                disabled={pending && Boolean(offer)}
                onClick={close}
              >
                {offer ? 'Cancel' : 'Close'}
              </button>
              <button
                type="button"
                className="button secondary btn-modal sec"
                disabled={pending}
                onClick={() => void handoff()}
              >
                Open in Discord
              </button>
              {offer && (
                <button
                  type="button"
                  className="button primary btn-modal pri"
                  disabled={pending || disabled}
                  onClick={() => void confirm()}
                >
                  Confirm acceptance
                </button>
              )}
            </div>
          </div>
        </dialog>
      )}
    </Context>
  );
}
