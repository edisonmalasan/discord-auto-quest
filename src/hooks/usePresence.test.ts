import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { usePresence } from './usePresence';

it('unmounts at once on close when motion is not allowed', () => {
  const { result, rerender } = renderHook(({ open }) => usePresence(open), { initialProps: { open: true } });
  expect(result.current).toEqual({ mounted: true, leaving: false });
  act(() => rerender({ open: false }));
  expect(result.current).toEqual({ mounted: false, leaving: false });
});
