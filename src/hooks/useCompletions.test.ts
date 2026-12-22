import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { QuestCompletion } from '../types/work';

const handlers = new Map<string, (event: {payload: unknown}) => void>();
const unlisten = vi.fn();
vi.mock('@tauri-apps/api/event', () => ({listen: vi.fn(async (name, handler) => {handlers.set(name, handler);return unlisten;})}));
const {useCompletions} = await import('./useCompletions');

it('shows a confirmed completion once, supports dismiss, and releases listeners', async()=>{
  const {result, unmount}=renderHook(()=>useCompletions());
  await waitFor(()=>expect(handlers.has('quest-completed')).toBe(true));
  const quest:QuestCompletion={questId:'123',name:'Example quest'};
  act(()=>handlers.get('quest-completed')!({payload:quest}));
  expect(result.current.completion).toEqual(quest);
  act(()=>result.current.dismissCompletion());
  act(()=>handlers.get('quest-completed')!({payload:quest}));
  expect(result.current.completion).toBeNull();
  unmount();expect(unlisten).toHaveBeenCalled();
});

it('delivers two completions arriving in one act in order, and clears closeError when Work stops', async()=>{
  const {result, rerender}=renderHook(({working})=>useCompletions(working),{initialProps:{working:true}});
  await waitFor(()=>expect(handlers.has('app-close-error')).toBe(true));
  const a:QuestCompletion={questId:'a1',name:'First'},b:QuestCompletion={questId:'b2',name:'Second'};
  act(()=>{handlers.get('quest-completed')!({payload:a});handlers.get('quest-completed')!({payload:b});});
  expect(result.current.completion).toEqual(a);
  act(()=>result.current.dismissCompletion());
  expect(result.current.completion).toEqual(b);
  act(()=>handlers.get('app-close-error')!({payload:'Stop Work first'}));
  expect(result.current.closeError).toBe('Stop Work first');
  rerender({working:false});
  expect(result.current.closeError).toBeNull();
});
