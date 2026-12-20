import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { searchQuests, type QuestView, type QuestViews } from '../lib/quest-view';
import { AppMark } from './AppMark';
import { AboutPopover } from './AboutPopover';
import { QuestIndex } from './QuestIndex';
import type { QuestCompletion, WorkState } from '../types/work';
import { NotificationCenter, useNotifications } from './Notifications';
import { OngoingQuests } from './OngoingQuests';
import { CompletedQuests } from './CompletedQuests';
import { AvailableFeatured } from './AvailableFeatured';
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
  stale: boolean;
  controls: ReactNode;
  connection: ReactNode;
  notices?: ReactNode;
  completion?: QuestCompletion | null;
  onDismissCompletion?: () => void;
  workState?: WorkState;
  onRefresh?: () => void;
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
  const [instantSwitch, setInstantSwitch] = useState(false);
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
    setInstantSwitch(instant);
    setView(next);
  }, []);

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
  const ambientMood =
    view === 'completed'
      ? 'completed'
      : view === 'available'
        ? `available-${availableSlide % 3}`
        : 'ongoing';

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
    void updates.check(true).then(() => {
      if (notify && !updates.state?.version) {
        notify({
          title: 'Updates checked',
          message: 'Checked for the latest Discord Auto Quest release.',
          kind: 'info',
        });
      }
    });
  }

  return (
    <div className="workspace">
      <div className="ambient-canvas" aria-hidden="true">
        <div className={`ambient-wash${ambientMood === 'ongoing' ? ' active' : ''}`} data-mood="ongoing" />
        <div className={`ambient-wash${ambientMood === 'available-0' ? ' active' : ''}`} data-mood="available-0" />
        <div className={`ambient-wash${ambientMood === 'available-1' ? ' active' : ''}`} data-mood="available-1" />
        <div className={`ambient-wash${ambientMood === 'available-2' ? ' active' : ''}`} data-mood="available-2" />
        <div className={`ambient-wash${ambientMood === 'completed' ? ' active' : ''}`} data-mood="completed" />
      </div>

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <AppMark />
          </div>
          <span className="brand-name">Discord Auto Quest</span>
        </div>

        <nav className="nav-section" aria-label="Your quests">
          <div className="nav-label" aria-hidden="true">Quests</div>
          <div className="nav-list">
            {VIEW_ORDER.map((key) => (
              <button
                type="button"
                className="nav-item"
                key={key}
                aria-current={view === key ? 'page' : undefined}
                onClick={() => selectView(key, false)}
              >
                <NavIcon kind={key} />
                <span>{labels[key]}</span>
                <span className="nav-right">
                  <span className="nav-count">{loading ? '—' : views[key].length}</span>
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
        </header>

        <div className="banners-stack">
          {notices}
          {stale && (
            <div className="banner banner-stale stale-notice" role="status">
              <span className="banner-text">
                Showing your last successful read. Reconnecting to Discord…
              </span>
              {onRefresh && (
                <button type="button" className="button secondary banner-btn" onClick={onRefresh}>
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
                    selectView('completed', false);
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
                {labels[view]} quests
              </h1>
              {view === 'ongoing' && workState && !loading && !stale && (
                <WorkStatus work={workState} active={active} />
              )}
            </div>

            <div className={`view-stage${instantSwitch ? ' instant' : ''}`} key={view}>
              {loading ? (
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
                  onBrowseAvailable={() => selectView('available', false)}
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
                        <div className="empty-state">
                          <NavIcon kind={view} />
                          <h2>No matching quests</h2>
                          <p>Try another quest, game, or publisher name.</p>
                          <button
                            type="button"
                            className="button secondary"
                            onClick={() => setQueries({ ...queries, available: '' })}
                          >
                            Clear search
                          </button>
                        </div>
                      )}
                    </section>
                  ) : (
                    <div className="empty-state">
                      <NavIcon kind={view} />
                      <h2>No available Orbs quests</h2>
                      <p>{empty.available}</p>
                    </div>
                  )}
                </>
              ) : cards.length > 0 ? (
                <QuestIndex
                  cards={cards}
                  stale={stale}
                  openMenuQuestId={openMenuQuestId}
                  onMenuChange={setMenu}
                />
              ) : (
                <div className="empty-state">
                  <NavIcon kind={view} />
                  <h2>
                    {queries[view].trim()
                      ? 'No matching quests'
                      : `No ${labels[view].toLowerCase()} quests`}
                  </h2>
                  <p>
                    {queries[view].trim()
                      ? 'Try another quest, game, or publisher name.'
                      : empty[view]}
                  </p>
                  {queries[view].trim() && (
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => setQueries({ ...queries, [view]: '' })}
                    >
                      Clear search
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function WorkStatus({ work, active }: { work: WorkState; active?: QuestViews['ongoing'][number] }) {
  if (work.phase === 'stopped') return null;
  const label = {
    working: active?.quest.name ?? 'Working',
    waiting: 'Waiting for quests',
    paused: 'Work paused',
    starting: 'Starting…',
    stopping: 'Stopping…',
  }[work.phase];
  const progress = active?.progress;
  const remaining = work.phase === 'working' && progress?.unit === 'seconds' &&
    progress.taskKind === work.activeTaskKind && !active?.expired
    ? Math.ceil(progress.target - progress.value)
    : 0;

  return (
    <div className="work-status-text" data-phase={work.phase}>
      <span className="phase-dot" />
      <span className="work-status-label" title={label}>{label}</span>
      {remaining > 0 && (
        <span className="work-remaining">
          {Math.floor(remaining / 60)}m {String(remaining % 60).padStart(2, '0')}s left
        </span>
      )}
    </div>
  );
}

function RefreshButton({ onRefresh }: { onRefresh: () => void }) {
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number | null>(null);
  const tooltip = useTooltip('Refresh live feed');

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <button
      type="button"
      className={`icon-circle-btn${spinning ? ' spinning' : ''}`}
      aria-label="Refresh live feed"
      {...tooltip}
      onClick={() => {
        setSpinning(false);
        requestAnimationFrame(() => setSpinning(true));
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setSpinning(false), 420);
        onRefresh();
      }}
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
