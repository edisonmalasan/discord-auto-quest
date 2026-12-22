// Development-only visual fixture. Not imported by the production entry.
// Runs the real application against a simulated backend; nothing reaches Discord.
//
//   ?scene=working|waiting|paused|stopped|empty|loading|closed|failed|update
//   ?speed=60   simulated seconds counted per real second while working
//   ?scale=2    exercises 200% text/layout zoom without changing system settings
import { createRoot } from 'react-dom/client';
import { emit } from '@tauri-apps/api/event';
import { mockIPC } from '@tauri-apps/api/mocks';
import '../index.css';
import App from '../App';
import type { QuestSummary } from '../types/quests';
import type { UpdateState } from '../types/updates';
import { stoppedWork, type WorkState } from '../types/work';
import { makeFeed, makeQuest } from './fixtures/quests';
import { sampleQuests } from './fixtures/sample-quests';

const params = new URLSearchParams(location.search);
const scene = params.get('scene') ?? 'stopped';
const speed = Number(params.get('speed') ?? 60);
if (params.get('scale') === '2') {
  document.documentElement.style.setProperty('zoom', '2');
  document.documentElement.style.height = '50vh';
}

const accents = ['#e2563b', '#d9b44a', '#3aa0ff', '#d64f8c', '#19b37d', '#ef8b2c'];
let quests: QuestSummary[] = scene === 'empty' ? [] : [
  ...sampleQuests.map((quest, index) => ({ ...quest, accent: accents[index % accents.length] })),
  makeQuest({ id: '900', name: 'Trophy Hunt', gameTitle: 'Orbit Arcade', state: 'claimed', tasks: ['ACHIEVEMENT_IN_ACTIVITY'],
    taskDetails: [{ kind: 'ACHIEVEMENT_IN_ACTIVITY', value: 1, target: 3, unit: 'count', platform: null }] }),
  makeQuest({ id: '901', name: 'Deep Field', gameTitle: 'Deep Field', accent: '#7a5cff', rewardOrbs: 500 }),
];
let work: WorkState = stoppedWork();

const eligible = () => quests.filter((quest) => quest.state === 'claimed' && !quest.tasks.includes('ACHIEVEMENT_IN_ACTIVITY'));

function overview(next: Partial<WorkState>) {
  const active = next.activeQuestId === undefined ? work.activeQuestId : next.activeQuestId;
  const pending = eligible().filter((quest) => quest.id !== active).map((quest) => quest.id);
  work = {
    ...work,
    ...next,
    pendingQuestIds: pending,
    queuedCount: pending.length,
    skippedQuests: quests
      .filter((quest) => quest.state === 'claimed' && quest.tasks.includes('ACHIEVEMENT_IN_ACTIVITY'))
      .map((quest) => ({ questId: quest.id, reason: 'manual_play' as const })),
  };
  void emit('work-state', work);
}

function begin() {
  const next = eligible()[0];
  if (!next) return overview({ phase: 'waiting', activeQuestId: null, activeTaskKind: null });
  overview({ phase: 'working', activeQuestId: next.id, activeTaskKind: next.taskDetails[0].kind });
}

function tick() {
  if (work.phase !== 'working') return;
  quests = quests.map((quest) => quest.id !== work.activeQuestId ? quest : {
    ...quest,
    taskDetails: quest.taskDetails.map((task) => ({ ...task, value: Math.min(task.target ?? 0, (task.value ?? 0) + speed) })),
  });
  const active = quests.find((quest) => quest.id === work.activeQuestId);
  const task = active?.taskDetails[0];
  if (active && task && (task.value ?? 0) >= (task.target ?? 0)) complete(active.id);
}

function complete(id: string) {
  const done = quests.find((quest) => quest.id === id);
  if (!done) return;
  quests = quests.map((quest) => quest.id !== id ? quest : {
    ...quest, state: 'completed', completedAt: new Date().toISOString(),
    rewardClaimState: 'unclaimed', rewardClaimable: true, rewardExpiresAt: '2099-01-01T00:00:00Z',
  });
  void emit('quest-completed', { questId: id, name: done.name });
  if (eligible().length) begin();
  else { work = stoppedWork(); void emit('work-state', work); }
}

const update: UpdateState = {
  status: scene === 'update' ? 'available' : 'up-to-date', installed: true, currentVersion: '1.6.0',
  version: scene === 'update' ? '1.7.0' : null,
  notes: scene === 'update' ? '### Added\n\n- A new workspace.\n- **Faster** reads.\n\n### Fixed\n\n- `Stop` now recovers.' : null,
  progress: null, message: null,
};
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

mockIPC(async (command, payload) => {
  const id = String((payload as { id?: string } | undefined)?.id ?? '');
  switch (command) {
    case 'app_version': return '1.6.0';
    case 'take_launch_notice': return false;
    case 'discord_status':
      return scene === 'closed'
        ? { running: false, installed: true, ready: false, action: 'Discord is closed. Restart Discord to open it so the application can read your quests.', profile: null }
        : { running: true, installed: true, ready: true, action: null, profile: null };
    case 'list_discord_quests':
      if (scene === 'loading') return new Promise(() => {});
      if (scene === 'failed') throw { code: 'NETWORK_UNAVAILABLE', message: 'Discord stopped answering the quest read. Try again to reconnect.', retryable: true };
      await wait(350);
      return makeFeed({ claimed: quests.filter((q) => q.state !== 'available'), available: quests.filter((q) => q.state === 'available') });
    case 'work_status': return work;
    case 'start_quest_work': await wait(700); begin(); return work;
    case 'stop_quest_work': await wait(500); work = stoppedWork(); void emit('work-state', work); return work;
    case 'review_quest_offer': {
      await wait(500);
      const offer = quests.find((quest) => quest.id === id)!;
      return { status: 'review', id, name: offer.name, reward: `${offer.rewardOrbs} Orbs`, expiresAt: offer.expiresAt,
        requirements: offer.taskDetails.map((task) => ({ kind: task.kind, target: task.target })), revision: 'r1', platform: 'desktop' };
    }
    case 'confirm_quest_acceptance':
      await wait(700);
      quests = quests.map((quest) => quest.id === id ? { ...quest, state: 'claimed' } : quest);
      if (work.phase === 'waiting') begin(); else overview({});
      return { status: 'accepted', id };
    case 'check_for_updates':
    case 'update_status': return update;
    case 'notification_preferences': return { enabled: true, installed: true };
    case 'set_notification_preferences': return { enabled: Boolean((payload as { enabled?: boolean }).enabled), installed: true };
    default: return null;
  }
}, { shouldMockEvents: true });

if (scene === 'working') begin();
else if (scene === 'waiting') overview({ phase: 'waiting' });
else if (scene === 'paused') overview({ phase: 'paused', activeQuestId: eligible()[0]?.id ?? null, message: 'Discord disconnected. Reconnect and confirm Stop before starting Work again.' });
else overview({});
window.setInterval(tick, 1000);

// Lets a visual check finish the active quest on demand.
Object.assign(window, { finishActiveQuest: () => work.activeQuestId && complete(work.activeQuestId) });

createRoot(document.getElementById('root')!).render(<App />);
