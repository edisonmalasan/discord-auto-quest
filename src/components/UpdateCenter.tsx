import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useUpdates } from '../hooks/useUpdates';
import { AppMark } from './AppMark';
import { ReleaseNotes } from './ReleaseNotes';

type UpdateContextValue = ReturnType<typeof useUpdates> & {
  working: boolean;
  reviewOpen: boolean;
  openReview: (trigger?: HTMLElement | null) => void;
  closeReview: () => void;
  reviewOrigin: React.RefObject<HTMLElement | null>;
};

const UpdateContext = createContext<UpdateContextValue | null>(null);
export const useUpdateContext = () => useContext(UpdateContext);

export function UpdateProvider({ working, children }: { working: boolean; children: ReactNode }) {
  const updates = useUpdates();
  const [reviewOpen, setReviewOpen] = useState(false);
  const reviewOrigin = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!updates.state?.version) setReviewOpen(false);
  }, [updates.state?.version]);

  const openReview = useCallback((trigger?: HTMLElement | null) => {
    if (trigger) reviewOrigin.current = trigger;
    setReviewOpen(true);
  }, []);

  const closeReview = useCallback(() => {
    setReviewOpen(false);
  }, []);

  return (
    <UpdateContext value={{ ...updates, working, reviewOpen, openReview, closeReview, reviewOrigin }}>
      {children}
    </UpdateContext>
  );
}

export function UpdateSettings() {
  const updates = useUpdateContext();
  if (!updates) return null;
  return (
    <div className="update-settings">
      <button
        type="button"
        className="button secondary"
        disabled={updates.checking || updates.installing}
        onClick={() => void updates.check(true)}
      >
        {updates.checking ? 'Checking for updates…' : 'Check for updates'}
      </button>
      {updates.checkMessage && <p role="status">{updates.checkMessage}</p>}
      {updates.error && <p role="alert">{updates.error}</p>}
      {updates.preferences?.installed && (
        <div className="notification-setting">
          <label className="toggle-row">
            <span>Windows notifications</span>
            <input
              type="checkbox"
              className="ios-switch-input"
              checked={updates.preferences.enabled}
              disabled={updates.savingPreferences}
              onChange={(event) => void updates.setNotifications(event.target.checked)}
            />
          </label>
          <p className="toggle-sub">Notify when a quest finishes.</p>
          {updates.preferenceError && <p role="alert">{updates.preferenceError}</p>}
        </div>
      )}
    </div>
  );
}

export function UpdateCenter() {
  const updates = useUpdateContext();
  const [linkError, setLinkError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const bannerTrigger = useRef<HTMLButtonElement>(null);
  const pending = updates?.installing ?? false;
  const confirming = updates?.reviewOpen ?? false;

  useEffect(() => {
    setLinkError(null);
  }, [updates?.state?.version, updates?.state?.notes]);

  useEffect(() => {
    const element = dialog.current;
    if (!confirming || !element) return;
    if (!element.open) {
      if (element.showModal) element.showModal();
      else element.setAttribute('open', '');
    }
    if (!pending) cancel.current?.focus();
  }, [confirming, pending]);

  if (!updates) return null;
  const { state, error } = updates;
  if (!state?.version) return null;

  const transferring = pending || state.status === 'downloading' || state.status === 'installing';
  const progress =
    state.progress !== null && Number.isFinite(state.progress)
      ? Math.max(0, Math.min(100, state.progress))
      : undefined;
  const activeError = error ?? linkError;
  const hasNotes = Boolean(state.notes?.trim());

  function close() {
    if (pending) return;
    setLinkError(null);
    dialog.current?.close?.();
    updates!.closeReview();
    const target = updates!.reviewOrigin.current?.isConnected
      ? updates!.reviewOrigin.current
      : bannerTrigger.current;
    target?.focus();
  }

  async function confirm() {
    if (await updates!.install()) {
      dialog.current?.close?.();
      updates!.closeReview();
    }
  }

  return (
    <>
      <aside className="update-banner banner banner-update" aria-label="Application update">
        <div className="banner-content">
          <p className="update-summary" role="status">
            {state.status === 'downloading'
              ? `Downloading ${state.version}${progress === undefined ? '…' : ` · ${Math.round(progress)}%`}`
              : transferring
                ? `Installing ${state.version}…`
                : `Discord Auto Quest ${state.version} is available`}
          </p>
          {!state.installed && (
            <p className="update-detail">
              Portable version: download the new ZIP and replace the app after closing it.
            </p>
          )}
          {state.status === 'downloading' && (
            <progress aria-label="Update download" max={100} value={progress} />
          )}
          {activeError && !confirming && (
            <p className="update-error" role="alert">
              {activeError}
            </p>
          )}
        </div>
        {state.installed ? (
          <button
            ref={bannerTrigger}
            type="button"
            className="button secondary banner-btn"
            disabled={transferring}
            onClick={(event) => updates.openReview(event.currentTarget)}
          >
            Review update
          </button>
        ) : (
          <button
            type="button"
            className="button secondary banner-btn"
            onClick={() => void updates.download()}
          >
            Download new ZIP
          </button>
        )}
      </aside>

      {confirming && (
        <dialog
          ref={dialog}
          className="update-dialog"
          aria-modal="true"
          aria-labelledby="update-title"
          aria-describedby="update-description"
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
          <div className="update-dialog-header modal-head">
            <button
              type="button"
              className="modal-close-x"
              aria-label="Close update dialog"
              disabled={pending}
              onClick={close}
            >
              ×
            </button>
            <div className="modal-head-top">
              <div className="modal-app-icon" aria-hidden="true">
                <AppMark />
              </div>
              <div className="modal-head-titles">
                <h2 id="update-title">Update to {state.version}?</h2>
                <div className="modal-version-line update-version-meta tabular">
                  <span className="ver-current">v{state.currentVersion}</span>
                  <span aria-hidden="true">→</span>
                  <span className="ver-next">v{state.version}</span>
                  <span aria-hidden="true">·</span>
                  <span>Windows x64</span>
                </div>
              </div>
            </div>
            <p id="update-description" className="sr-only">
              {updates.working ? 'Work will stop before the update installs. ' : ''}
              Discord Auto Quest will close and restart to finish updating.
            </p>
            {updates.working && (
              <div className="modal-callout">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v5" />
                  <path d="M12 16h.01" />
                </svg>
                <span>
                  Active Work will stop cleanly before installing so quest cleanup finishes first.
                </span>
              </div>
            )}
          </div>

          {hasNotes && (
            <div className="update-release-notes modal-band">
              <h3>Release notes</h3>
              <ReleaseNotes notes={state.notes!} onLinkError={setLinkError} />
            </div>
          )}

          {pending && (
            <div className="update-dialog-status">
              {state.status === 'downloading' ? (
                <div className="update-download-progress">
                  <div className="download-progress-head">
                    <p className="tabular" role="status">
                      Downloading the update{progress === undefined ? '…' : ` · ${Math.round(progress)}%`}
                    </p>
                  </div>
                  <progress aria-label="Update download progress" max={100} value={progress} />
                </div>
              ) : (
                <p role="status">Preparing the update…</p>
              )}
            </div>
          )}

          {activeError && (
            <p className="update-dialog-error" role="alert">
              {activeError}
            </p>
          )}

          <div className="update-buttons modal-foot">
            <span className="modal-foot-hint">App will restart automatically</span>
            <div className="modal-foot-actions">
              <button
                ref={cancel}
                type="button"
                className="button secondary btn-modal sec"
                disabled={pending}
                onClick={close}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button primary btn-modal pri"
                disabled={transferring}
                onClick={() => void confirm()}
              >
                {updates.working ? 'Stop Work and update' : 'Update now'}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
