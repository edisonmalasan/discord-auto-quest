import {render, screen, within} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
import {OngoingQuests} from './OngoingQuests';
import { QuestWorkspace } from './QuestWorkspace';
import {buildQuestViews} from '../lib/quest-view';
import {makeFeed,makeQuest} from '../test/fixtures/quests';
import {stoppedWork} from '../types/work';
vi.mock('@tauri-apps/plugin-opener',()=>({openUrl:vi.fn()}));
it('renders regular Active and Pending cards with Up next and Queued and preserves Active during search',()=>{
  const cards=buildQuestViews(makeFeed({claimed:['active','next','later','manual'].map(id=>makeQuest({id,name:id,state:'claimed'}))}),Date.now()).ongoing;
  const work={...stoppedWork(),phase:'working' as const,activeQuestId:'active',pendingQuestIds:['next','later'],skippedQuests:[{questId:'manual',reason:'manual_play' as const}]};
  const props={cards,work,query:'',stale:false,openMenuQuestId:null,onMenuChange:vi.fn()};
  const view=render(<OngoingQuests {...props}/>);
  const queue = within(screen.getByRole('region', { name: 'Work queue' }));
  const articles = queue.getAllByRole('article');
  expect(articles.map(card => card.getAttribute('aria-label'))).toEqual(['active', 'next', 'later']);
  articles.forEach((card, i) => {
    expect(card).toHaveClass('quest-card');
    expect(card.parentElement).toBe(articles[0].parentElement);
    expect(card).toHaveTextContent(['Working', 'Up next', 'Queued'][i]);
  });
  expect(screen.getByRole('region',{name:'Needs manual play'})).toHaveTextContent('Auto-skipped');
  view.rerender(<OngoingQuests {...props} query="later"/>);
  expect(queue.getAllByRole('article')).toHaveLength(2);
  expect(queue.getByText('Working')).toBeInTheDocument();
  expect(queue.getByText('Queued')).toBeInTheDocument();
  expect(queue.queryByText('Up next')).toBeNull();
});

it('shows remaining time only for current, matching Discord progress', () => {
  const quest = makeQuest({
    state: 'claimed',
    taskDetails: [{ kind: 'PLAY_ON_DESKTOP', value: 576, target: 900, unit: 'seconds', platform: 'Desktop' }],
  });
  const views = buildQuestViews(makeFeed({ claimed: [quest] }), Date.now());
  const workState = { ...stoppedWork(), phase: 'working' as const, activeQuestId: quest.id, activeTaskKind: 'PLAY_ON_DESKTOP' };
  const props = { views, workState, loading: false, stale: false, connection: null, controls: null };
  const view = render(<QuestWorkspace {...props} />);
  expect(screen.getByText('5m 24s left')).toBeInTheDocument();
  view.rerender(<QuestWorkspace {...props} stale />);
  expect(screen.queryByText('5m 24s left')).toBeNull();
  view.rerender(<QuestWorkspace {...props} workState={{ ...workState, activeTaskKind: 'WATCH_VIDEO' }} />);
  expect(screen.queryByText('5m 24s left')).toBeNull();
  view.rerender(<QuestWorkspace {...props} workState={{ ...workState, phase: 'paused' }} />);
  expect(screen.getByText('Work paused')).toBeInTheDocument();
  expect(screen.queryByText('5m 24s left')).toBeNull();
  const atTarget = makeQuest({
    ...quest,
    taskDetails: [{ ...quest.taskDetails[0], value: 900 }],
  });
  view.rerender(<QuestWorkspace {...props} views={buildQuestViews(makeFeed({ claimed: [atTarget] }), Date.now())} />);
  expect(screen.queryByText(/\d+s left/)).toBeNull();
  expect(screen.getByText('Working')).toBeInTheDocument();
});
