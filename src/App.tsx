import { QuestWorkspace } from './components/QuestWorkspace';
import { useDiscord } from './hooks/useDiscord';
import { buildQuestViews } from './lib/quest-view';
import { ConnectionStatus } from './components/ConnectionStatus';
import { useState } from 'react';
import { EnrollmentProvider } from './components/Enrollment';
import { UpdateCenter, UpdateProvider, useUpdateContext } from './components/UpdateCenter';
import { useCompletions } from './hooks/useCompletions';
import { NotificationProvider } from './components/Notifications';
import { useCloseNotice } from './hooks/useCloseNotice';
import { useLaunchNotice } from './hooks/useLaunchNotice';

export default function App() {
  const discord = useDiscord();
  return (
    <NotificationProvider>
      <UpdateProvider working={discord.working}>
        <Workspace discord={discord} />
      </UpdateProvider>
    </NotificationProvider>
  );
}

function Workspace({ discord }: { discord: ReturnType<typeof useDiscord> }) {
  useLaunchNotice();
  useCloseNotice();
  const [reviewing, setReviewing] = useState(false);
  const updates = useUpdateContext();
  const { completion, closeError, dismissCompletion } = useCompletions(discord.working);
  const views = discord.feed
    ? buildQuestViews(discord.feed, Date.now())
    : { ongoing: [], available: [], completed: [] };
  const unreachable =
    discord.connectionState === 'closed' && !discord.status?.installed
      ? 'Install the Discord desktop app and sign in. Your quests appear here once it is open.'
      : discord.connectionState === 'closed' || discord.connectionState === 'restart-needed'
        ? 'Choose Restart Discord in the sidebar when you are ready. It interrupts whatever you are doing there.'
        : discord.connectionState === 'failed'
          ? 'Discord stopped answering. Choose Try again in the sidebar to reconnect.'
          : null;
  const acceptanceBlocked = ['starting', 'stopping', 'paused'].includes(discord.workState.phase);

  const workButtonLabel =
    discord.pendingAction === 'restart'
      ? 'Restarting Discord…'
      : discord.pendingAction === 'work'
        ? 'Starting…'
        : discord.pendingAction === 'stop'
          ? 'Stopping…'
          : discord.working
            ? 'Stop working'
            : 'Work my quests';

  const recoveryMessage =
    discord.operationError?.message ??
    (closeError && discord.working ? closeError : null) ??
    (discord.workState.phase === 'paused'
      ? discord.workState.message ?? 'Work paused. Reconnect and confirm Stop before continuing.'
      : null);

  return (
    <EnrollmentProvider
      run={discord.enrollment}
      refresh={discord.refresh}
      continuousWork={discord.working}
      selectDesktop={discord.selectDesktop}
      activeQuestId={discord.workState.activeQuestId}
      disabled={
        discord.busy ||
        Boolean(updates?.installing) ||
        discord.stale ||
        discord.connectionState !== 'connected' ||
        acceptanceBlocked
      }
      onActiveChange={setReviewing}
    >
      <QuestWorkspace
        views={views}
        workState={discord.workState}
        loading={!discord.feed}
        unreachable={unreachable}
        stale={discord.stale}
        onRefresh={discord.refresh}
        notices={
          <>
            <UpdateCenter />
            {recoveryMessage && (
              <div className="work-recovery banner banner-recovery" role="alert">
                <span className="banner-text">{recoveryMessage}</span>
                {discord.workState.phase === 'paused' && (
                  <button
                    type="button"
                    className="button secondary banner-btn"
                    disabled={reviewing || Boolean(updates?.installing) || discord.busy}
                    onClick={discord.stop}
                  >
                    Confirm Stop
                  </button>
                )}
                {discord.operationError && discord.workState.phase !== 'paused' && (
                  <button type="button" className="button secondary banner-btn" onClick={discord.dismissError}>
                    Dismiss
                  </button>
                )}
              </div>
            )}
          </>
        }
        completion={completion}
        onDismissCompletion={dismissCompletion}
        controls={
          <div className="global-controls work-controls">
            {discord.feed?.desktopApp === false && (
              <p className="desktop-notice">Working quests requires the Discord desktop client.</p>
            )}
            <button
              type="button"
              aria-busy={discord.pendingAction !== null && discord.pendingAction !== 'accept' && discord.pendingAction !== 'platform'}
              className={`button btn-global-work ${discord.working ? 'is-stop' : 'primary'}`}
              disabled={
                reviewing ||
                Boolean(updates?.installing) ||
                discord.busy ||
                (!discord.working &&
                  (discord.connectionState !== 'connected' || !discord.feed?.desktopApp))
              }
              onClick={discord.working ? discord.stop : discord.work}
            >
              {/* One shape: the stylesheet morphs it between play and stop. */}
              <svg className="work-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5L19 12L19 12L8 19Z" />
              </svg>
              <span key={workButtonLabel}>{workButtonLabel}</span>
            </button>
          </div>
        }
        connection={
          <ConnectionStatus
            state={discord.connectionState}
            status={discord.status}
            error={discord.error}
            busy={reviewing || discord.busy}
            onRestart={discord.restart}
            onRetry={discord.refresh}
          />
        }
      />
    </EnrollmentProvider>
  );
}
