import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { featuredOffers, questAccent, searchQuests, type QuestView, type QuestViews } from '../lib/quest-view';
import { AppMark } from './AppMark';
import { AboutPopover } from './AboutPopover';
import { QuestIndex } from './QuestIndex';
import type { QuestCompletion, WorkState } from '../types/work';
import { NotificationCenter, useNotifications } from './Notifications';
import { OngoingQuests } from './OngoingQuests';
import { CompletedQuests } from './CompletedQuests';
import { AvailableFeatured } from './AvailableFeatured';
import { EmptyState, NoMatches } from './EmptyState';
import { OrbFlight } from './OrbFlight';
import { RollingNumber } from './RollingNumber';
import { SessionStage } from './SessionStage';
import { useUpdateContext } from './UpdateCenter';
import { TooltipProvider, useTooltip } from './SmartTooltip';

const VIEW_ORDER: QuestView[] = ['ongoing', 'available', 'completed'];
const labels: Record<QuestView, string> = {
  ongoing: 'Ongoing',
  available: 'Available',
  completed: 'Completed',
};
const placeholders: Record<QuestView, string> = {
  ongoing: 'Search ongoing quests…',
  available: 'Search available Orbs quests…',
  completed: 'Search completed quests…',
};
const empty: Record<QuestView, string> = {
  ongoing: 'Accept a quest from Available or in Discord, then it will appear here.',
  available: 'There are no available Orbs quests right now. Check back later.',
  completed: 'Completed quests will appear here when Discord confirms them.',
};

interface Props {
  views: QuestViews;
  loading: boolean;
  /** Why no quests can be read yet. Shown instead of an endless loading state. */
  unreachable?: string | null;
  stale: boolean;
  controls: ReactNode;
  connection: ReactNode;
  notices?: ReactNode;
  completion?: QuestCompletion | null;
  onDismissCompletion?: () => void;
  workState?: WorkState;
  onRefresh?: () => Promise<void> | void;
}

export function QuestWorkspace(props: Props) {
  return (
    <TooltipProvider>
      <WorkspaceShell {...props} />
    </TooltipProvider>
  );
}

function WorkspaceShell({
  views,
  loading,
  unreachable,
  stale,
  controls,
  connection,
  notices,
  completion,
  onDismissCompletion,
  workState,
  onRefresh,
}: Props) {
  const notifications = useNotifications();
  const notify = notifications?.notify;
  const updates = useUpdateContext();

  const [view, setView] = useState<QuestView>('ongoing');
  // How the current view was reached: which way it lies from the last one, or
  // `instant` for keyboard switches, which never wait for motion.
  const [entrance, setEntrance] = useState<'forward' | 'back' | 'instant'>('forward');
  const [entering, setEntering] = useState(true);
  const [celebrated, setCelebrated] = useState<string | null>(null);
  const [availableSlide, setAvailableSlide] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [queries, setQueries] = useState<Record<QuestView, string>>({
    ongoing: '',
    available: '',
    completed: '',
  });
  const [openMenuQuestId, setMenu] = useState<string | null>(null);

  const scroll = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const positions = useRef<Record<QuestView, number>>({ ongoing: 0, available: 0, completed: 0 });

  const selectView = useCallback((next: QuestView, instant = false) => {
    setMenu(null);
    if (next === view) return;
    setEntrance(instant ? 'instant' : VIEW_ORDER.indexOf(next) > VIEW_ORDER.indexOf(view) ? 'forward' : 'back');
    setEntering(true);
    setView(next);
  }, [view]);

  // Cards arrive once per view, never again when live data adds or updates one.
  useEffect(() => {
    if (!entering || loading) return;
    const timer = window.setTimeout(() => setEntering(false), 700);
    return () => window.clearTimeout(timer);
  }, [entering, loading, view]);

  const cards = searchQuests(views[view], queries[view]);
  const visibleIds = new Set(cards.map((card) => card.quest.id));
  if (view === 'ongoing' && workState?.activeQuestId) visibleIds.add(workState.activeQuestId);

  useEffect(() => {
    if (completion && notify) {
      notify({
        key: `completed-${completion.questId}`,
        kind: 'completed',
        title: 'Quest completed',
        message: `${completion.name} completed. Claim your reward in Discord.`,
      });
      setCelebrated(completion.questId);
      onDismissCompletion?.();
    }
  }, [completion, notify, onDismissCompletion]);

  useEffect(() => {
    if (!notify || !workState || workState.phase === 'stopped') return;
    for (const item of workState.skippedQuests ?? []) {
      if (item.reason !== 'manual_play') continue;
      const quest = views.ongoing.find((card) => card.quest.id === item.questId)?.quest;
      if (quest) {
        notify({
          key: `manual-${quest.id}`,
          title: 'Automatically skipped by Work',
          message: `${quest.name} needs manual play. Work continues with eligible quests.`,
        });
      }
    }
  }, [workState, views.ongoing, notify]);

  useLayoutEffect(() => {
    if (scroll.current) {
      scroll.current.scrollTop = positions.current[view];
      setScrolled(scroll.current.scrollTop > 8);
    }
  }, [view]);

  useEffect(() => {
    if (openMenuQuestId && !visibleIds.has(openMenuQuestId)) {
      setMenu(null);
      heading.current?.focus();
    }
  }, [visibleIds, openMenuQuestId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey && !event.altKey && (event.key === 'f' || event.key === 'k')) {
        // The webview's own find bar cannot filter quests; this search can.
        event.preventDefault();
        if (!document.querySelector('dialog[open]')) searchInput.current?.select();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('dialog[open]')) return;

      if (event.key === '/') {
        event.preventDefault();
        searchInput.current?.focus();
      } else if (event.key === '1') {
        selectView('ongoing', true);
      } else if (event.key === '2') {
        selectView('available', true);
      } else if (event.key === '3') {
        selectView('completed', true);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectView]);

  const active = views.ongoing.find((card) => card.quest.id === workState?.activeQuestId);
  const working = workState?.phase === 'working' && !stale;
  const accent = questAccent(
    view === 'available' ? featuredOffers(views.available)[availableSlide] : view === 'ongoing' ? active : undefined,
  );

  function handleSidebarUpdates(event: React.MouseEvent<HTMLButtonElement>) {
    if (!updates) return;
    if (updates.state?.version) {
      if (updates.state.installed) {
        updates.openReview(event.currentTarget);
      } else {
        void updates.download();
      }
      return;
    }
    void updates.check(true).then((result) => {
      if (!result) return;
      if (result.status === 'error') {
        notify?.({
          title: 'Update check failed',
          message: result.message ?? 'Could not check for updates. Try again later.',
          kind: 'error',
        });
      } else if ('version' in result && result.version) {
        notify?.({ title: 'Update available', message: `Discord Auto Quest ${result.version} is ready to review.` });
      } else {
        notify?.({ title: 'You’re up to date', message: 'This is the latest Discord Auto Quest release.', kind: 'success' });
      }
    });
  }

  return (
    <div className="workspace">
      <div
        className="ambient-canvas"
        style={accent ? ({ '--wash': accent } as React.CSSProperties) : undefined}
        aria-hidden="true"
      >
        {VIEW_ORDER.map((key) => (
          <div className={`ambient-wash${view === key ? ' active' : ''}`} data-mood={key} key={key} />
        ))}
      </div>
      <OrbFlight completionId={celebrated} />

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <AppMark />
          </div>
          <span className="brand-name">Discord Auto Quest</span>
        </div>

        <nav className="nav-section" aria-label="Your quests">
          <div className="nav-label" aria-hidden="true">Quests</div>
          <div className="nav-list" data-instant={entrance === 'instant' || undefined}>
            <span className="nav-indicator" aria-hidden="true" />
            {VIEW_ORDER.map((key) => (
              <button
                type="button"
                className="nav-item"
                key={key}
                aria-current={view === key ? 'page' : undefined}
                aria-keyshortcuts={String(VIEW_ORDER.indexOf(key) + 1)}
                onClick={() => selectView(key)}
              >
                <span className="nav-glyph" data-orb-target={key === 'completed' || undefined}>
                  <NavIcon kind={key} />
                  {key === 'ongoing' && working && <span className="nav-live" />}
                </span>
                <span>{labels[key]}</span>
                <span className="nav-right">
                  <span className="nav-count">{loading ? '—' : <RollingNumber value={views[key].length} />}</span>
                </span>
              </button>
            ))}
          </div>
        </nav>

        <div className="sidebar-bottom sidebar-utils">
          {updates && (
            <button
              type="button"
              className="util-btn"
              title="Updates"
              disabled={updates.checking || updates.installing}
              onClick={handleSidebarUpdates}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 20h14" />
              </svg>
              <span>Updates</span>
              {Boolean(updates.state?.version) && (
                <span className="util-dot visible" aria-hidden="true" />
              )}
            </button>
          )}
          <AboutPopover />
          {connection}
        </div>
      </aside>

      <main className="quest-main">
        <header className={`workspace-header top-bar${scrolled ? ' scrolled' : ''}`}>
          <label className={`search-field search-wrap${queries[view] ? ' has-value' : ''}`}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="sr-only">Search {labels[view].toLowerCase()} quests</span>
            <input
              ref={searchInput}
              type="search"
              value={queries[view]}
              placeholder={placeholders[view]}
              autoComplete="off"
              onChange={(event) => setQueries({ ...queries, [view]: event.target.value })}
            />
            <span className="search-kbd" aria-hidden="true">
              /
            </span>
            {queries[view] && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search input"
                onClick={() => {
                  setQueries({ ...queries, [view]: '' });
                  searchInput.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </label>

          <div className="workspace-controls top-actions">
            {onRefresh && <RefreshButton onRefresh={onRefresh} />}
            <NotificationCenter
              onCompleted={() => {
                selectView('completed', true);
                heading.current?.focus();
              }}
            />
            {controls}
          </div>
          {/* Progress stays in sight from every view while Work runs. */}
          <span
            className="session-line"
            data-on={working || undefined}
            style={{ transform: `scaleX(${working ? (active?.progress?.percent ?? 0) / 100 : 0})` }}
            aria-hidden="true"
          />
        </header>

        <div className="banners-stack">
          {notices}
          {stale && (
            <div className="banner banner-stale stale-notice" role="status">
              <span className="banner-text">
                Showing your last successful read. Reconnecting to Discord…
              </span>
              {onRefresh && (
                <button type="button" className="button secondary banner-btn" onClick={() => void onRefresh()}>
                  Reconnect
                </button>
              )}
            </div>
          )}
          {completion && !notifications && (
            <div className="completion-notice banner banner-update" role="status">
              <span className="banner-text">
                {completion.name} completed. Claim your reward in Discord.
              </span>
              <div className="banner-actions">
                <button
                  type="button"
                  className="button secondary banner-btn"
                  onClick={() => {
                    selectView('completed');
                    onDismissCompletion?.();
                  }}
                >
                  View completed
                </button>
                <button
                  type="button"
                  className="button secondary banner-btn"
                  aria-label="Dismiss completion notification"
                  onClick={onDismissCompletion}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>

        <div
          ref={scroll}
          className="workspace-scroll"
          onScroll={(event) => {
            const top = event.currentTarget.scrollTop;
            positions.current[view] = top;
            setScrolled(top > 8);
          }}
        >
          <section className="quest-content" aria-labelledby="view-title">
            <div className="view-header">
              <h1 id="view-title" ref={heading} tabIndex={-1}>
                <span key={view} className="view-title" data-entrance={entrance}>{labels[view]} quests</span>
              </h1>
            </div>

            <div className="view-stage" data-entrance={entrance} data-entering={(entering && entrance !== 'instant') || undefined} key={view}>
              {view === 'ongoing' && workState && !loading && (views.ongoing.length > 0 || workState.phase !== 'stopped') && (
                <SessionStage
                  cards={views.ongoing}
                  work={workState}
                  stale={stale}
                  onBrowseAvailable={() => selectView('available')}
                />
              )}
              {loading && unreachable ? (
                <EmptyState title="Quests can’t be read yet">{unreachable}</EmptyState>
              ) : loading ? (
                <div role="status" aria-label="Loading quests">
                  <span className="sr-only">Loading quests…</span>
                  <div className="quest-grid" aria-hidden="true">
                    {[1, 2, 3].map((n) => (
                      <div className="card-skeleton" key={n}>
                        <div />
                        <span />
                        <span />
                      </div>
                    ))}
                  </div>
                </div>
              ) : view === 'ongoing' && workState && (views.ongoing.length > 0 || workState.phase !== 'stopped') ? (
                <OngoingQuests
                  cards={views.ongoing}
                  work={workState}
                  query={queries.ongoing}
                  stale={stale}
                  openMenuQuestId={openMenuQuestId}
                  onMenuChange={setMenu}
                  onClear={() => setQueries({ ...queries, ongoing: '' })}
                />
              ) : view === 'completed' && views.completed.length > 0 ? (
                <CompletedQuests
                  cards={views.completed}
                  query={queries.completed}
                  stale={stale}
                  openMenuQuestId={openMenuQuestId}
                  onMenuChange={setMenu}
                  onClear={() => setQueries({ ...queries, completed: '' })}
                />
              ) : view === 'available' ? (
                <>
                  {!queries.available.trim() && views.available.length > 0 && (
                    <AvailableFeatured
                      cards={views.available}
                      stale={stale}
                      onSlideChange={setAvailableSlide}
                    />
                  )}
                  {views.available.length > 0 ? (
                    <section className="quest-group" aria-label="All available Orbs quests">
                      <div className="section-head">
                        <h2 className="section-title">
                          All Orbs offers <span className="section-count">{cards.length}</span>
                        </h2>
                      </div>
                      {cards.length > 0 ? (
                        <QuestIndex
                          cards={cards}
                          stale={stale}
                          openMenuQuestId={openMenuQuestId}
                          onMenuChange={setMenu}
                        />
                      ) : (
                        <NoMatches onClear={() => setQueries({ ...queries, available: '' })} />
                      )}
                    </section>
                  ) : (
                    <EmptyState title="No available Orbs quests">{empty.available}</EmptyState>
                  )}
                </>
              ) : cards.length > 0 ? (
                <QuestIndex
                  cards={cards}
                  stale={stale}
                  openMenuQuestId={openMenuQuestId}
                  onMenuChange={setMenu}
                />
              ) : queries[view].trim() ? (
                <NoMatches onClear={() => setQueries({ ...queries, [view]: '' })} />
              ) : (
                <EmptyState
                  title={`No ${labels[view].toLowerCase()} quests`}
                  action={view === 'ongoing' ? 'Browse Available' : 'Go to Ongoing'}
                  onAction={() => selectView(view === 'ongoing' ? 'available' : 'ongoing')}
                >
                  {empty[view]}
                </EmptyState>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

/** One turn of the refresh icon, in step with its stylesheet animation. */
const TURN_MS = 600;

function RefreshButton({ onRefresh }: { onRefresh: () => Promise<void> | void }) {
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const tooltip = useTooltip('Refresh live feed');

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function refresh() {
    if (spinning) return;
    setSpinning(true);
    const started = performance.now();
    await onRefresh();
    // Finish the turn it is in, so the icon always comes to rest upright.
    const elapsed = performance.now() - started;
    const rest = Math.max(1, Math.ceil(elapsed / TURN_MS)) * TURN_MS - elapsed;
    timer.current = window.setTimeout(() => setSpinning(false), rest);
  }

  return (
    <button
      type="button"
      className={`icon-circle-btn${spinning ? ' spinning' : ''}`}
      aria-label="Refresh live feed"
      {...tooltip}
      onClick={() => void refresh()}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <path d="M21 3v6h-6" />
      </svg>
    </button>
  );
}

function NavIcon({ kind }: { kind: QuestView }) {
  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === 'ongoing' ? (
        <>
          <path d="M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0" />
          <path d="M10 8l6 4-6 4z" />
        </>
      ) : kind === 'available' ? (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="m16 8-2.5 5.5L8 16l2.5-5.5z" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12.2 2.8 2.8L16.5 9.2" />
        </>
      )}
    </svg>
  );
}
