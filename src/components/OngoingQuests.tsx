import { searchQuests, type QuestCardModel } from '../lib/quest-view';
import { workOverview } from '../lib/work-overview';
import type { WorkState } from '../types/work';
import { QuestIndex } from './QuestIndex';

interface Props {
  cards: QuestCardModel[];
  work: WorkState;
  query: string;
  stale: boolean;
  openMenuQuestId: string | null;
  onMenuChange: (id: string | null) => void;
  onClear?: () => void;
  onBrowseAvailable?: () => void;
}

export function OngoingQuests({ cards, work, query, onClear, onBrowseAvailable, ...props }: Props) {
  const groups = workOverview(cards, work);
  const running = work.phase !== 'stopped';
  const filtered = {
    active: groups.active,
    pending: searchQuests(groups.pending, query),
    manual: searchQuests(groups.manual, query),
    attention: searchQuests(groups.attention, query),
  };
  const reasons = new Map((work.skippedQuests ?? []).map((item) => [item.questId, item.reason]));
  const labels = {
    desktop_required: 'Desktop required',
    unsupported: 'Unsupported task',
    unavailable: 'Not ready for Work',
    manual_play: 'Needs manual play',
  };
  const activeStatus =
    work.phase === 'paused'
      ? 'Paused'
      : work.phase === 'stopping'
        ? 'Stopping…'
        : work.phase === 'starting'
          ? 'Starting…'
          : 'Working';

  return (
    <>
      {work.phase === 'waiting' && (
        <div className="work-waiting" role="status">
          <div>
            <strong>Waiting for accepted quests</strong>
            <span>Eligible quests accepted from Available or Discord join Work automatically.</span>
          </div>
          {onBrowseAvailable && (
            <button type="button" className="button secondary banner-btn" onClick={onBrowseAvailable}>
              Browse Available
            </button>
          )}
        </div>
      )}

      {work.activeQuestId && running && !groups.active.length && (
        <p className="stale-notice" role="status">
          The active quest is not in the latest view. Confirm Stop before continuing.
        </p>
      )}

      {filtered.active.length > 0 && (
        <section className="quest-group" aria-label="Active now">
          <div className="section-head">
            <h2 className="section-title">
              Active now <span className="section-count">{activeStatus}</span>
            </h2>
            <p className="section-subtitle">Progress updates live from your Discord desktop client.</p>
          </div>
          <QuestIndex
            cards={filtered.active}
            {...props}
            badges={new Map(filtered.active.map((card) => [card.quest.id, activeStatus]))}
          />
        </section>
      )}

      {filtered.pending.length > 0 && (
        <section className="quest-group" aria-label="Pending">
          <div className="section-head">
            <h2 className="section-title">
              Pending <span className="section-count">{filtered.pending.length}</span>
            </h2>
            <p className="section-subtitle">
              {!running
                ? 'Starts in this order when you enable Work.'
                : work.phase === 'paused'
                  ? 'On hold until Work resumes.'
                  : 'Runs automatically in this order.'}
            </p>
          </div>
          <QuestIndex
            cards={filtered.pending}
            {...props}
            badges={
              new Map(
                groups.pending.map((card, index) => [
                  card.quest.id,
                  !running ? 'Pending' : index === 0 ? 'Up next' : 'Queued',
                ]),
              )
            }
          />
        </section>
      )}

      {filtered.manual.length > 0 && (
        <section className="quest-group" aria-label="Needs manual play">
          <div className="section-head">
            <h2 className="section-title">
              Needs manual play <span className="section-count">{filtered.manual.length}</span>
            </h2>
            <p className="section-subtitle">
              {running
                ? 'Automatically skipped by Work. Complete these objectives in Discord.'
                : 'Work automatically skips these objectives when started.'}
            </p>
          </div>
          <QuestIndex
            cards={filtered.manual}
            {...props}
            badges={
              new Map(
                groups.manual.map((card) => [card.quest.id, running ? 'Auto-skipped' : 'Manual play']),
              )
            }
          />
        </section>
      )}

      {filtered.attention.length > 0 && (
        <section className="quest-group" aria-label="Needs attention">
          <div className="section-head">
            <h2 className="section-title">
              Needs attention <span className="section-count">{filtered.attention.length}</span>
            </h2>
            <p className="section-subtitle">
              These quests remain in Ongoing. Review their requirements or continue in Discord.
            </p>
          </div>
          <QuestIndex
            cards={filtered.attention}
            {...props}
            badges={
              new Map(
                groups.attention.map((card) => [
                  card.quest.id,
                  card.expired ? 'Expired' : labels[reasons.get(card.quest.id) ?? 'unavailable'],
                ]),
              )
            }
          />
        </section>
      )}

      {!Object.values(filtered).some((group) => group.length > 0) && query.trim() && (
        <div className="empty-state">
          <h2>No matching quests</h2>
          <p>Try another quest, game, or publisher name.</p>
          {onClear && (
            <button type="button" className="button secondary" onClick={onClear}>
              Clear search
            </button>
          )}
        </div>
      )}
    </>
  );
}
