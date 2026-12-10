import { QuestWorkspace } from './components/QuestWorkspace';
import { useDiscord } from './hooks/useDiscord';
import { buildQuestViews } from './lib/quest-view';
import { workOverview } from './lib/work-overview';
import { ConnectionStatus } from './components/ConnectionStatus';
import { useState } from 'react';
import { EnrollmentProvider } from './components/Enrollment';
import { UpdateCenter, UpdateProvider, useUpdateContext } from './components/UpdateCenter';
import { useCompletions } from './hooks/useCompletions';
import { NotificationProvider } from './components/Notifications';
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
  const [reviewing, setReviewing] = useState(false);
  const updates = useUpdateContext();
  const { completion, closeError, dismissCompletion } = useCompletions();
  const views = discord.feed
    ? buildQuestViews(discord.feed, Date.now())
    : { ongoing: [], available: [], completed: [] };
  const acceptanceBlocked = ['starting', 'stopping', 'paused'].includes(discord.workState.phase);
  const overview = workOverview(views.ongoing, discord.workState);
  const eligibleCount = overview.active.length + overview.pending.length;

  const workStatusLabel =
    discord.workState.phase === 'working'
      ? `Working · 1 of ${Math.max(1, eligibleCount)}`
      : discord.workState.phase === 'waiting'
        ? 'Waiting for quests'
        : discord.workState.phase === 'paused'
          ? 'Work paused'
          : discord.workState.phase === 'starting'
            ? 'Starting…'
            : discord.workState.phase === 'stopping'
              ? 'Stopping…'
              : null;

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
            {workStatusLabel && (
              <span
                className="work-status-text visible"
                data-phase={discord.workState.phase}
                aria-hidden="true"
              >
                <span className="phase-dot" />
                <span>{workStatusLabel}</span>
              </span>
            )}
            <button
              type="button"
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
              {discord.working ? (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="5" y="5" width="14" height="14" rx="2.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M7.5 4.8v14.4L19 12z" />
                </svg>
              )}
              <span>{workButtonLabel}</span>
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
