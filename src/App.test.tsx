import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeQuest, makeFeed } from './test/fixtures/quests';
import { stoppedWork } from './types/work';
import type { DiscordStatus, QuestFeed } from './types/quests';
const status = vi.fn<() => Promise<DiscordStatus>>();
const list = vi.fn<() => Promise<QuestFeed>>();
let backendWork=stoppedWork();
const work = vi.fn(); const stop = vi.fn(); const restart = vi.fn();
const activation = vi.fn<() => Promise<boolean>>();
const nativeListeners = new Map<string, (event: {payload: unknown}) => void>();
vi.mock('@tauri-apps/api/core', () => ({ invoke: (command: string) => command === 'take_launch_notice' ? activation() : Promise.reject(new Error('Unavailable in this test')) }));
vi.mock('@tauri-apps/api/event', () => ({ listen: async (event: string, handler: (event: {payload: unknown}) => void) => {
 nativeListeners.set(event, handler);
 return () => { if (nativeListeners.get(event) === handler) nativeListeners.delete(event); };
} }));
vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: vi.fn() }));
vi.mock('./lib/ipc', () => ({
 questWorkStatus: async()=>backendWork,
 discordStatus: () => status(), listDiscordQuests: () => list(),
 startQuestWork: () => work(), stopQuestWork: () => stop(), relaunchDiscord: () => restart(),
 appVersion: () => Promise.resolve('0.1.0'),
 toAppError: (v: unknown) => typeof v === 'object' && v && 'message' in v ? v : { code: 'UNKNOWN', message: String(v), retryable: true },
}));
const { default: App } = await import('./App');
const feed = makeFeed({
 claimed: [makeQuest({ id: '1', name: 'Active Quest', state: 'claimed' }),
   makeQuest({ id: '3', name: 'Finished Quest', state: 'completed', rewardClaimState: 'claimed' })],
 available: [makeQuest({ id: '2', name: 'Offered Quest' })],
});
describe('the quest workspace', () => {
 afterEach(()=>vi.useRealTimers());
 beforeEach(() => {
  vi.clearAllMocks(); status.mockResolvedValue({ installed: true, ready: true, action: null, profile: null });
  backendWork=stoppedWork();
  nativeListeners.clear(); activation.mockResolvedValue(false);
  list.mockResolvedValue(feed); work.mockImplementation(async()=>{backendWork={...stoppedWork(),phase:'waiting'};return backendWork;}); stop.mockImplementation(async()=>{backendWork=stoppedWork();return backendWork;}); restart.mockResolvedValue(undefined);
 });
 it('handles a repeat launch without resetting navigation, search, or running Work, and expires its notice', async () => {
  vi.useFakeTimers(); backendWork={...stoppedWork(),phase:'waiting'};
  render(<App/>); await act(async()=>{});
  await act(async()=>{screen.getByRole('button',{name:/Available.*1/}).click();});
  const search=screen.getByRole('searchbox');
  fireEvent.change(search,{target:{value:'Offered'}});
  activation.mockResolvedValueOnce(true);
  await act(async()=>{nativeListeners.get('app-activation-requested')?.({payload:null});});
  expect(screen.getByText('Discord Auto Quest is already running')).toBeInTheDocument();
  expect(screen.getByRole('searchbox')).toHaveValue('Offered');
  expect(screen.getByRole('button',{name:/Available.*1/})).toHaveAttribute('aria-current','page');
  expect(screen.getByRole('button',{name:'Stop working'})).toBeEnabled();
  expect(work).not.toHaveBeenCalled(); expect(stop).not.toHaveBeenCalled(); expect(restart).not.toHaveBeenCalled();
  await act(async()=>{await vi.advanceTimersByTimeAsync(5000);});
  expect(screen.queryByText('Discord Auto Quest is already running')).toBeNull();
 });
 it('recovers a repeat launch before the webview listener is ready, and permits a later repeat notice', async () => {
  vi.useFakeTimers(); activation.mockResolvedValueOnce(true);
  render(<App/>); await act(async()=>{});
  expect(screen.getByText('Discord Auto Quest is already running')).toBeInTheDocument();
  await act(async()=>{await vi.advanceTimersByTimeAsync(5000);});
  activation.mockResolvedValueOnce(true);
  await act(async()=>{nativeListeners.get('app-activation-requested')?.({payload:null});});
  expect(screen.getByText('Discord Auto Quest is already running')).toBeInTheDocument();
  // A redundant wakeup cannot replay an already consumed launch.
  await act(async()=>{nativeListeners.get('app-activation-requested')?.({payload:null});});
  expect(screen.getByRole('button',{name:'Notifications, 2 unread'})).toBeInTheDocument();
 });
 it('starts in Ongoing and navigates to distinct live views', async () => {
  render(<App />); await screen.findByText('Active Quest');
  const nav = screen.getByRole('navigation', { name: 'Your quests' });
  expect(within(nav).getByRole('button', { name: /Ongoing.*1/ })).toHaveAttribute('aria-current', 'page');
  expect(screen.queryByText('Offered Quest')).not.toBeInTheDocument();
  await userEvent.click(within(nav).getByRole('button', { name: /Available/ }));
  expect(await screen.findByText('Offered Quest')).toBeInTheDocument();
  await userEvent.click(within(nav).getByRole('button', { name: /Completed/ }));
  expect(await screen.findByText('Finished Quest')).toBeInTheDocument();
 });
 it('retains a separate search per view and keeps counts independent of results', async () => {
  render(<App />); await screen.findByText('Active Quest');
  await userEvent.type(screen.getByRole('searchbox'), 'missing');
  expect(screen.getByText('No matching quests')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Ongoing.*1/ })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /Available.*1/ }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  await userEvent.click(screen.getByRole('button', { name: /Ongoing.*1/ }));
  expect(screen.getByRole('searchbox')).toHaveValue('missing');
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.getByText('Active Quest')).toBeInTheDocument();
 });
 it('shows loading instead of zero counts before the first feed', async () => {
  list.mockReturnValue(new Promise(() => {})); render(<App />);
  expect(screen.getByRole('status', { name: 'Loading quests' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Ongoing.*0/ })).not.toBeInTheDocument();
 });
 it('shows the brand and backend version with independent-project notices in About', async () => {
  render(<App />); await screen.findByText('Active Quest');
  expect(screen.getAllByText('Discord Auto Quest').length).toBeGreaterThan(0);
  await userEvent.click(screen.getByRole('button', { name: 'Settings & About' }));
  expect(await screen.findByText('0.1.0')).toBeInTheDocument();
  expect(screen.getByText(/not affiliated with, endorsed by/i)).toBeInTheDocument();
 });
 it('keeps one global work control and changes it to Stop after a successful run', async () => {
  render(<App />); await screen.findByText('Active Quest');
  expect(screen.getAllByRole('button', { name: 'Work my quests' })).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'Work my quests' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Stop working' }));
  await waitFor(() => expect(stop).toHaveBeenCalledTimes(1));
 });
 it('arms continuous Work with an empty queue and reports waiting', async()=>{
  list.mockResolvedValue(makeFeed()); render(<App/>);
  await screen.findByText('No ongoing quests');
  await userEvent.click(screen.getByRole('button',{name:'Work my quests'}));
  expect(await screen.findByRole('button',{name:'Stop working'})).toBeEnabled();
  expect(screen.getByText('Waiting for accepted quests')).toBeInTheDocument();
 });
 it('refreshes the percentage ring during Work and keeps completion tied to Discord', async () => {
  vi.useFakeTimers();
  const video = makeQuest({ id: 'video', name: 'Video Quest', state: 'claimed',
   taskDetails: [{ kind: 'WATCH_VIDEO', value: 0, target: 100, unit: 'seconds', platform: null }] });
  list.mockResolvedValue(makeFeed({ claimed: [video] }));
  render(<App />); await act(async()=>{});
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','0');
  await act(async()=>{screen.getByRole('button',{name:'Work my quests'}).click();});
  for (const value of [5, 25, 99]) {
   list.mockResolvedValue(makeFeed({ claimed: [{ ...video, taskDetails: [{ ...video.taskDetails![0], value }] }] }));
   await act(async()=>{await vi.advanceTimersByTimeAsync(4000);});
   expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow',String(value));
   expect(screen.getByRole('button',{name:'Stop working'})).toBeEnabled();
   expect(screen.getByRole('button',{name:/Completed.*0/})).toBeInTheDocument();
  }
  list.mockResolvedValue(makeFeed({ claimed: [{ ...video, state:'completed', completedAt:'2026-10-24' }] }));
  await act(async()=>{await vi.advanceTimersByTimeAsync(4000);});
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:/Completed.*1/})).toBeInTheDocument();
 });
 it('never restarts Discord unless the user clicks the deliberate action', async () => {
  status.mockResolvedValue({ installed: true, ready: false, action: 'Restarting Discord interrupts your activity.', profile: null });
  render(<App />); const button = await screen.findByRole('button', { name: 'Restart Discord' });
  expect(restart).not.toHaveBeenCalled(); await userEvent.click(button);
  await waitFor(() => expect(restart).toHaveBeenCalledTimes(1));
 });
 it('reports a operation failure without pretending it started', async () => {
  work.mockRejectedValue({ code: 'NOT_SUPPORTED', message: 'The quest operation did not attach.', retryable: false });
  render(<App />); await screen.findByText('Active Quest');
  await userEvent.click(screen.getByRole('button', { name: 'Work my quests' }));
  expect(await screen.findByText('The quest operation did not attach.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Stop working' })).not.toBeInTheDocument();
 });
 it('keeps last data visible but disables live actions until a failed poll recovers',async()=>{
  vi.useFakeTimers();render(<App/>);await act(async()=>{});
  list.mockRejectedValueOnce({code:'IO_ERROR',message:'Temporary reader failure',retryable:true});
  await act(async()=>{await vi.advanceTimersByTimeAsync(4000)});
  expect(screen.getByText('Active Quest')).toBeInTheDocument();
  expect(screen.getByText(/last successful read/)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Work my quests'})).toBeDisabled();
  await act(async()=>{await vi.advanceTimersByTimeAsync(4000)});
  expect(screen.queryByText('Temporary reader failure')).not.toBeInTheDocument();
  expect(screen.queryByText(/last successful read/)).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Work my quests'})).toBeEnabled();
 });
 it('explains why a non-desktop feed cannot be worked',async()=>{
  list.mockResolvedValue({...feed,desktopApp:false});render(<App/>);
  await screen.findByText('Active Quest');
  expect(screen.getByRole('button',{name:'Work my quests'})).toBeDisabled();
  expect(screen.getByText('Working quests requires the Discord desktop client.')).toBeInTheDocument();
 });
 it('separates unclaimed and claimed quests in Completed while keeping sidebar counts independent of search', async () => {
  list.mockResolvedValue(makeFeed({
   claimed: [
    makeQuest({ id: 'c1', name: 'Claimed Later', state: 'completed', completedAt: '2026-10-22', rewardClaimState: 'claimed' }),
    makeQuest({ id: 'c2', name: 'Ready To Claim', state: 'completed', completedAt: '2026-10-20', rewardClaimState: 'unclaimed', rewardClaimable: true, rewardExpiresAt: '2099-01-01' }),
   ],
  }));
  render(<App />);
  const nav = screen.getByRole('navigation', { name: 'Your quests' });
  await userEvent.click(await within(nav).findByRole('button', { name: /Completed.*2/ }));
  const content = screen.getByRole('region', { name: 'Completed quests' });
  const regions = within(content).getAllByRole('region');
  expect(regions.map(region => region.getAttribute('aria-label'))).toEqual(['Unclaimed rewards', 'Claimed rewards']);
  expect(within(regions[0]).getByRole('heading', { level: 2, name: /^Unclaimed rewards 1$/ })).toBeInTheDocument();
  expect(within(regions[1]).getByRole('heading', { level: 2, name: /^Claimed rewards 1$/ })).toBeInTheDocument();
  expect(within(regions[0]).getByRole('article', { name: 'Ready To Claim' })).toBeInTheDocument();
  expect(within(regions[1]).getByRole('article', { name: 'Claimed Later' })).toBeInTheDocument();
  await userEvent.type(screen.getByRole('searchbox'), 'Ready');
  expect(screen.queryByRole('region', { name: 'Claimed rewards' })).toBeNull();
  expect(within(nav).getByRole('button', { name: /Completed.*2/ })).toBeInTheDocument();
  await userEvent.type(screen.getByRole('searchbox'), 'xyz');
  expect(screen.getByText('No matching quests')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.getByRole('region', { name: 'Claimed rewards' })).toBeInTheDocument();
 });
 it('shows No completed quests when there are no completed quests', async () => {
  list.mockResolvedValue(makeFeed());
  render(<App />);
  const nav = screen.getByRole('navigation', { name: 'Your quests' });
  await userEvent.click(await within(nav).findByRole('button', { name: /Completed.*0/ }));
  expect(screen.getByText('No completed quests')).toBeInTheDocument();
  expect(screen.queryByText('No matching quests')).toBeNull();
 });
 it('supports keyboard shortcuts for view switching and search focus, plus manual refresh', async () => {
  render(<App />); await screen.findByText('Active Quest');
  const nav = screen.getByRole('navigation', { name: 'Your quests' });
  fireEvent.keyDown(document, { key: '2' });
  expect(within(nav).getByRole('button', { name: /Available.*1/ })).toHaveAttribute('aria-current', 'page');
  fireEvent.keyDown(document, { key: '3' });
  expect(within(nav).getByRole('button', { name: /Completed.*1/ })).toHaveAttribute('aria-current', 'page');
  fireEvent.keyDown(document, { key: '1' });
  expect(within(nav).getByRole('button', { name: /Ongoing.*1/ })).toHaveAttribute('aria-current', 'page');
  fireEvent.keyDown(document, { key: '/' });
  expect(screen.getByRole('searchbox')).toHaveFocus();
  const callsBefore = list.mock.calls.length;
  await userEvent.click(screen.getByRole('button', { name: 'Refresh live feed' }));
  await waitFor(() => expect(list.mock.calls.length).toBeGreaterThan(callsBefore));
 });
 it('automatically resets the Work button back to Work my quests when all accepted quests finish', async () => {
  work.mockImplementation(async () => {
   backendWork = { ...stoppedWork(), phase: 'working', activeQuestId: '1', activeTaskKind: 'WATCH_VIDEO' };
   return backendWork;
  });
  render(<App />);
  await screen.findByText('Active Quest');
  await userEvent.click(screen.getByRole('button', { name: 'Work my quests' }));
  expect(await screen.findByRole('button', { name: 'Stop working' })).toBeEnabled();
  // Backend completes the last accepted quest and emits stopped state
  backendWork = stoppedWork();
  list.mockResolvedValue(makeFeed({
   claimed: [
    makeQuest({ id: '1', name: 'Active Quest', state: 'completed', completedAt: '2026-12-10', rewardClaimState: 'unclaimed' }),
    makeQuest({ id: '3', name: 'Finished Quest', state: 'completed', rewardClaimState: 'claimed' }),
   ],
   available: [makeQuest({ id: '2', name: 'Offered Quest' })],
  }));
  await act(async () => { nativeListeners.get('work-state')?.({ payload: stoppedWork() }); });
  expect(await screen.findByRole('button', { name: 'Work my quests' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'Stop working' })).not.toBeInTheDocument();
  expect(await screen.findByText('No ongoing quests')).toBeInTheDocument();
 });
});

describe('a failed Work start', () => {
 it('shows a banner that Dismiss removes', async () => {
  vi.clearAllMocks(); backendWork=stoppedWork(); nativeListeners.clear(); activation.mockResolvedValue(false);
  status.mockResolvedValue({ installed: true, ready: true, action: null, profile: null }); list.mockResolvedValue(feed);
  work.mockRejectedValue({ code: 'NETWORK_UNAVAILABLE', message: 'Discord refused to start Work', retryable: true });
  render(<App/>); await act(async()=>{});
  await act(async()=>{screen.getByRole('button',{name:'Work my quests'}).click();});
  expect(await screen.findByText('Discord refused to start Work')).toBeInTheDocument();
  await act(async()=>{screen.getByRole('button',{name:'Dismiss'}).click();});
  expect(screen.queryByText('Discord refused to start Work')).toBeNull();
 });
});
