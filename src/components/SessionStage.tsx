import type { QuestCardModel } from '../lib/quest-view';
import { workOverview } from '../lib/work-overview';
import type { WorkState } from '../types/work';
import { Orb, type OrbMood } from './Orb';
import { QuestImage } from './QuestImage';
import { RollingNumber } from './RollingNumber';

interface Props {
  cards: QuestCardModel[];
  work: WorkState;
  stale: boolean;
  onBrowseAvailable: () => void;
}

const MOODS: Record<WorkState['phase'], OrbMood> = {
  stopped: 'idle',
  starting: 'busy',
  working: 'working',
  waiting: 'waiting',
  stopping: 'busy',
  paused: 'paused',
};

/** Seconds left for the active task, or null when Discord has not measured it. */
function secondsLeft(active: QuestCardModel | undefined, work: WorkState): number | null {
  const progress = active?.progress;
  if (work.phase !== 'working' || !progress || active?.expired) return null;
  if (progress.unit !== 'seconds' || progress.taskKind !== work.activeTaskKind) return null;
  return Math.max(0, Math.ceil(progress.target - progress.value));
}

/** What the Work session is doing right now, as Discord last reported it. */
export function SessionStage({ cards, work, stale, onBrowseAvailable }: Props) {
  const { active: [active], pending } = workOverview(cards, work);
  const left = stale ? null : secondsLeft(active, work);
  const running = active && work.phase !== 'stopped';
  const orbs = pending.reduce((sum, card) => sum + (card.quest.rewardOrbs ?? 0), 0);
  const percent = running ? active.progress?.percent : undefined;

  return (
    <section className="session-stage" data-phase={work.phase} data-stale={stale || undefined} aria-label="Work session">
      {running && (
        <div className="session-art" key={active.quest.id} aria-hidden="true">
          <QuestImage src={active.quest.banner} alt="" />
        </div>
      )}
      <div className="session-orb" data-orb-origin>
        <Orb
          mood={stale ? 'idle' : MOODS[work.phase]}
          level={percent === undefined ? 14 : Math.max(6, percent)}
          label={percent === undefined ? undefined : `${percent}%`}
        />
      </div>
      <div className="session-copy">
        <p className="session-title" role="status" key={`${work.phase}-${active?.quest.id ?? ''}`}>
          {title()}
        </p>
        <p className="session-detail">{detail()}</p>
      </div>
      {work.phase === 'waiting' && (
        <button type="button" className="button secondary" onClick={onBrowseAvailable}>
          Browse Available
        </button>
      )}
    </section>
  );

  function title() {
    switch (work.phase) {
      case 'working': return active?.quest.name ?? 'Working';
      case 'waiting': return 'Waiting for accepted quests';
      case 'paused': return 'Work paused';
      case 'starting': return 'Starting…';
      case 'stopping': return 'Stopping…';
      case 'stopped':
        if (!pending.length) return 'Nothing for Work to pick up';
        return pending.length === 1 ? '1 quest ready' : `${pending.length} quests ready`;
    }
  }

  function detail() {
    if (stale) return 'Showing the last reading until Discord answers again.';
    switch (work.phase) {
      case 'working':
        return (
          <>
            {left === null ? <span>In progress</span>
              : left > 0 ? <span className="tabular">{Math.floor(left / 60)}m {String(left % 60).padStart(2, '0')}s left</span>
                : <span>Waiting for Discord to confirm completion</span>}
            {pending[0] && <span className="session-next">Up next: {pending[0].quest.name}</span>}
          </>
        );
      case 'waiting': return 'Eligible quests accepted from Available or Discord join Work automatically.';
      case 'paused': return 'Nothing new starts until you confirm Stop.';
      case 'starting': return 'Handing the first quest to Discord.';
      case 'stopping': return 'Waiting for Discord to confirm cleanup.';
      case 'stopped':
        if (!pending.length) return 'These quests need manual play or your attention first.';
        return orbs > 0
          ? <><RollingNumber value={orbs} /> Orbs to earn. Choose Work my quests to begin.</>
          : 'Choose Work my quests to begin.';
    }
  }
}
