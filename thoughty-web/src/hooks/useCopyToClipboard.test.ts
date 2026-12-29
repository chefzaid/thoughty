import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCopyToClipboard } from './useCopyToClipboard';

describe('useCopyToClipboard', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('tracks copied and failed states and resets on request', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const { result } = renderHook(() => useCopyToClipboard());
    expect(result.current.status).toBe('idle');
    expect(result.current.copied).toBe(false);

    await act(async () => {
      await expect(result.current.copy('hello')).resolves.toBe(true);
    });
    expect(result.current.status).toBe('copied');
    expect(result.current.copied).toBe(true);

    act(() => result.current.reset());
    expect(result.current.status).toBe('idle');

    await act(async () => {
      await expect(result.current.copy('hello')).resolves.toBe(false);
    });
    expect(result.current.status).toBe('failed');
    expect(result.current.copied).toBe(false);
  });

  it('automatically resets to idle after resetAfterMs and cleans up on unmount', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const { result, unmount } = renderHook(() => useCopyToClipboard(1500));

    await act(async () => {
      await result.current.copy('transcript');
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(result.current.status).toBe('idle');

    await act(async () => {
      await result.current.copy('transcript');
    });
    unmount();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
  });
});
