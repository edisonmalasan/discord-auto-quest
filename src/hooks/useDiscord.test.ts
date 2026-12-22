import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stoppedWork, type WorkState } from '../types/work';
import type { DiscordStatus, QuestFeed } from '../types/quests';

const discordStatus = vi.fn<() => Promise<DiscordStatus>>();
const listDiscordQuests = vi.fn<() => Promise<QuestFeed>>();
const startQuestWork = vi.fn<() => Promise<WorkState>>();
const stopQuestWork = vi.fn<() => Promise<WorkState>>();
const relaunchDiscord = vi.fn<() => Promise<void>>();
const questEnrollment = vi.fn();
const questWorkStatus = vi.fn();
const selectQuestDesktop = vi.fn();
let backendWork = stoppedWork();
const nativeListeners = new Map<string, (event: {payload: unknown}) => void>();

vi.mock('@tauri-apps/api/event', () => ({
  listen: async (event: string, handler: (event: {payload: unknown}) => void) => {
    nativeListeners.set(event, handler);
    return () => { if (nativeListeners.get(event) === handler) nativeListeners.delete(event); };
  },
}));

vi.mock('../lib/ipc', () => ({
  questWorkStatus: () => questWorkStatus(),
  selectQuestDesktop: (...args: unknown[]) => selectQuestDesktop(...args),
  questEnrollment: (...args: unknown[]) => questEnrollment(...args),
  discordStatus: () => discordStatus(),
  listDiscordQuests: () => listDiscordQuests(),
  startQuestWork: () => startQuestWork(),
  stopQuestWork: () => stopQuestWork(),
  relaunchDiscord: () => relaunchDiscord(),
  attachDiscord: () => Promise.resolve(),
  appVersion: () => Promise.resolve('0.1.0'),
  isAppError: (value: unknown) => typeof value === 'object' && value !== null && 'code' in value,
  toAppError: (value: unknown) =>
    typeof value === 'object' && value !== null && 'code' in value
      ? value
      : { code: 'UNKNOWN', message: String(value), retryable: true },
}));

const { useDiscord } = await import('./useDiscord');

describe('useDiscord', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    nativeListeners.clear();
    backendWork=stoppedWork();
    questWorkStatus.mockImplementation(async()=>backendWork);
    relaunchDiscord.mockResolvedValue();
    stopQuestWork.mockImplementation(async()=>{backendWork=stoppedWork();return backendWork;});
    startQuestWork.mockImplementation(async()=>{backendWork={...stoppedWork(),phase:'waiting'};return backendWork;});
    discordStatus.mockResolvedValue({ installed: true, ready: true, action: null, profile: null });
    listDiscordQuests.mockResolvedValue({ available: [], claimed: [], expired: 0, desktopApp: true, runningGames: [] });
  });
  afterEach(() => vi.useRealTimers());

  it('serializes acceptance with Work and never starts Work after acceptance', async () => {
    let finish!: (value: {status:string;id:string}) => void;
    questEnrollment.mockReturnValue(new Promise(resolve => {finish=resolve;}));
    const {result}=renderHook(()=>useDiscord());
    await waitFor(()=>expect(result.current.connectionState).toBe('connected'));
    let pending!: Promise<unknown>;
    act(()=>{pending=result.current.enrollment('123','reviewed');});
    expect(result.current.busy).toBe(true);
    act(()=>result.current.work()); expect(startQuestWork).not.toHaveBeenCalled();
    await expect(result.current.enrollment('123','reviewed')).rejects.toThrow();
    await act(async()=>{finish({status:'accepted',id:'123'});await pending;});
    expect(questEnrollment).toHaveBeenCalledTimes(1); expect(startQuestWork).not.toHaveBeenCalled();
  });
  it('selects Desktop with a fresh read and never enables Work',async()=>{
    selectQuestDesktop.mockResolvedValue({status:'selected',id:'123',platform:'desktop'});
    const {result}=renderHook(()=>useDiscord());await waitFor(()=>expect(result.current.connectionState).toBe('connected'));
    const reads=listDiscordQuests.mock.calls.length;
    await act(async()=>{await result.current.selectDesktop('123');});
    expect(selectQuestDesktop).toHaveBeenCalledWith('123');expect(listDiscordQuests.mock.calls.length).toBeGreaterThan(reads);expect(startQuestWork).not.toHaveBeenCalled();
  });
  it('blocks platform changes to the active Work job',async()=>{
    questWorkStatus.mockResolvedValue({...stoppedWork(),phase:'working',activeQuestId:'123',activeTaskKind:'PLAY_ON_DESKTOP'});
    const {result}=renderHook(()=>useDiscord());await waitFor(()=>expect(result.current.connectionState).toBe('connected'));
    await expect(result.current.selectDesktop('123')).rejects.toThrow(/active Work/);expect(selectQuestDesktop).not.toHaveBeenCalled();
  });

  it('restores an active backend session after a webview reload', async () => {
    questWorkStatus.mockResolvedValue({...stoppedWork(),phase:'waiting',activeQuestId:null,activeTaskKind:null,queuedCount:0,message:'Waiting for accepted quests'});
    const {result}=renderHook(()=>useDiscord());
    await waitFor(()=>expect(result.current.connectionState).toBe('connected'));
    expect(result.current.working).toBe(true);
    expect(result.current.workState.phase).toBe('waiting');
    expect(startQuestWork).not.toHaveBeenCalled();
  });
  it('allows deliberate acceptance while an established continuous session waits', async () => {
    questWorkStatus.mockResolvedValue({...stoppedWork(),phase:'waiting',activeQuestId:null,activeTaskKind:null,queuedCount:0,message:null});
    questEnrollment.mockResolvedValue({status:'accepted',id:'123'});
    const {result}=renderHook(()=>useDiscord());
    await waitFor(()=>expect(result.current.connectionState).toBe('connected'));
    await act(async()=>{await result.current.enrollment('123','reviewed');});
    expect(questEnrollment).toHaveBeenCalledWith('123','reviewed');
    expect(startQuestWork).not.toHaveBeenCalled();
  });

  it('retains the last read as stale and clears a recovered read error', async () => {
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(result.current.feed).not.toBeNull());
    const original = result.current.feed;
    listDiscordQuests.mockRejectedValueOnce({ code: 'NETWORK_UNAVAILABLE', message: 'Connection lost', retryable: true });
    act(() => { void result.current.refresh(); });
    await waitFor(() => expect(result.current.stale).toBe(true));
    expect(result.current.feed).toBe(original);
    act(() => { void result.current.refresh(); });
    await waitFor(() => expect(result.current.stale).toBe(false));
    expect(result.current.error).toBeNull();
  });

  it('ignores an old read after an explicit restart creates a newer generation', async () => {
    let resolveOld!: (feed: QuestFeed) => void;
    listDiscordQuests.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve; }));
    const newer: QuestFeed = { available: [], claimed: [], expired: 22, desktopApp: true, runningGames: [] };
    listDiscordQuests.mockResolvedValue(newer);
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(listDiscordQuests).toHaveBeenCalledTimes(1));
    act(() => result.current.restart());
    await waitFor(() => expect(result.current.feed?.expired).toBe(22));
    await act(async () => resolveOld({ ...newer, expired: 99 }));
    expect(result.current.feed?.expired).toBe(22);
  });

  it('guards two same-tick Work calls before React rerenders', async () => {
    let acknowledge!: (value: WorkState) => void;
    startQuestWork.mockReturnValue(new Promise(resolve => { acknowledge = resolve; }));
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(result.current.feed).not.toBeNull());
    act(() => { result.current.work(); result.current.work(); });
    expect(startQuestWork).toHaveBeenCalledTimes(1);
    await act(async () => acknowledge({...stoppedWork(),phase:'waiting'}));
  });

  it('keeps Stop available and prevents another Work after an uncertain dispatch', async () => {
    startQuestWork.mockRejectedValue({ code: 'OPERATION_UNCERTAIN', message: 'Work outcome is unknown. Try Stop before working again.', retryable: false });
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(result.current.feed).not.toBeNull());
    act(() => result.current.work());
    await waitFor(() => expect(result.current.busy).toBe(false));
    expect(result.current.working).toBe(true);
    act(() => result.current.work());
    expect(startQuestWork).toHaveBeenCalledTimes(1);
    act(() => result.current.stop());
    await waitFor(() => expect(stopQuestWork).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.working).toBe(false));
  });

  it('does not erase a failed Stop when a later read succeeds', async () => {
    stopQuestWork.mockRejectedValue(Error('Stop failed'));
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(result.current.feed).not.toBeNull());
    act(() => result.current.work());
    await waitFor(() => expect(result.current.working).toBe(true));
    await waitFor(() => expect(result.current.busy).toBe(false));
    act(() => result.current.stop());
    await waitFor(() => expect(result.current.operationError?.message).toContain('Stop failed'));
    listDiscordQuests.mockResolvedValue({ available: [], claimed: [], expired: 77, desktopApp: true, runningGames: [] });
    act(() => { void result.current.refresh(); });
    await waitFor(() => expect(result.current.feed?.expired).toBe(77));
    expect(result.current.operationError?.message).toContain('Stop failed');
    expect(result.current.working).toBe(true);
  });

  it('distinguishes closed Discord and never restarts it by itself', async () => {
    discordStatus.mockResolvedValue({ installed: true, ready: false, running: false, action: 'Discord is closed', profile: null });
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(result.current.connectionState).toBe('closed'));
    expect(relaunchDiscord).not.toHaveBeenCalled();
    expect(listDiscordQuests).not.toHaveBeenCalled();
  });

  it('recovers when Discord finishes starting after the initial status check', async () => {
    vi.useFakeTimers();
    discordStatus.mockResolvedValueOnce({
      installed: true, ready: false, action: 'Restart Discord', profile: null,
    }).mockResolvedValue({
      installed: true, ready: true, action: null, profile: null,
    });
    const feed: QuestFeed = {
      available: [], claimed: [], expired: 3, desktopApp: true, runningGames: [],
    };
    listDiscordQuests.mockResolvedValue(feed);

    const { result } = renderHook(() => useDiscord());
    await act(async () => {});
    expect(result.current.phase).toBe('blocked');
    expect(result.current.feed).toBeNull();

    await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
    expect(result.current.phase).toBe('ready');
    expect(result.current.feed).toEqual(feed);
    expect(result.current.error).toBeNull();
  });

  it('says the quest operation is running once it has run', async () => {
    discordStatus.mockResolvedValue({
      installed: true,
      ready: true,
      action: null,
      profile: null,
    });
    listDiscordQuests.mockResolvedValue({
      available: [],
      claimed: [],
      expired: 0,
      desktopApp: true,
      runningGames: [],
    });
    startQuestWork.mockImplementation(async()=>{backendWork={...stoppedWork(),phase:'waiting'};return backendWork;});

    const { result } = renderHook(() => useDiscord());

    await waitFor(() => expect(result.current.phase).toBe('ready'));

    await act(async () => {
      result.current.work();
    });

    await waitFor(() => expect(result.current.working).toBe(true));
    expect(startQuestWork).toHaveBeenCalled();
  });

  it('retries the quest read when the debugger opens before Discord finishes loading', async () => {
    vi.useFakeTimers();
    discordStatus.mockResolvedValue({
      installed: true, ready: true, action: null, profile: null,
    });
    const feed: QuestFeed = {
      available: [], claimed: [], expired: 58, desktopApp: true, runningGames: [],
    };
    listDiscordQuests
      .mockRejectedValueOnce({ code: 'INVALID_PAYLOAD', message: 'Quest store is loading', retryable: false })
      .mockResolvedValue(feed);

    const { result } = renderHook(() => useDiscord());
    await act(async () => {});
    expect(result.current.phase).toBe('ready');
    expect(result.current.error?.code).toBe('INVALID_PAYLOAD');

    await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
    expect(result.current.feed).toEqual(feed);
    expect(result.current.error).toBeNull();
  });

  it('returns to stopped state and allows restarting Work when backend auto-stops after completing all tasks', async () => {
    startQuestWork.mockImplementation(async () => {
      backendWork = { ...stoppedWork(), phase: 'working', activeQuestId: '1', activeTaskKind: 'WATCH_VIDEO' };
      return backendWork;
    });
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(result.current.connectionState).toBe('connected'));
    act(() => result.current.work());
    await waitFor(() => expect(result.current.workState.phase).toBe('working'));
    expect(result.current.working).toBe(true);
    backendWork = stoppedWork();
    act(() => { void result.current.refresh(); });
    await waitFor(() => expect(result.current.working).toBe(false));
    expect(result.current.workState.phase).toBe('stopped');
    act(() => result.current.work());
    await waitFor(() => expect(startQuestWork).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.working).toBe(true));
  });

  it('immediately reflects backend work-state stopped events and refreshes the quest feed', async () => {
    startQuestWork.mockImplementation(async () => {
      backendWork = { ...stoppedWork(), phase: 'working', activeQuestId: '1', activeTaskKind: 'WATCH_VIDEO' };
      return backendWork;
    });
    const { result } = renderHook(() => useDiscord());
    await waitFor(() => expect(result.current.connectionState).toBe('connected'));
    await waitFor(() => expect(nativeListeners.has('work-state')).toBe(true));
    act(() => result.current.work());
    await waitFor(() => expect(result.current.working).toBe(true));
    await waitFor(() => expect(result.current.busy).toBe(false));
    const readsBefore = listDiscordQuests.mock.calls.length;
    backendWork = stoppedWork();
    act(() => { nativeListeners.get('work-state')?.({ payload: stoppedWork() }); });
    expect(result.current.working).toBe(false);
    expect(result.current.workState.phase).toBe('stopped');
    await waitFor(() => expect(listDiscordQuests.mock.calls.length).toBeGreaterThan(readsBefore));
  });
});
