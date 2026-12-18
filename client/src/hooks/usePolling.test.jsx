import { act, renderHook, waitFor } from '@testing-library/react';
import { usePolling } from './usePolling';

describe('usePolling', () => {
  it('ignores a slow poll that returns an older cart version', async () => {
    let resolveSlow;
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ id: 'cart1', version: 3 })
      .mockImplementationOnce(() => new Promise((r) => { resolveSlow = r; }));
    const { result } = renderHook(() => usePolling(fetcher, { interval: 10 }));
    await waitFor(() => expect(result.current.data?.version).toBe(3));

    // A mutation lands with version 5 while the second poll is in flight.
    act(() => { result.current.apply({ id: 'cart1', version: 5, title: 'fresh' }); });
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    await act(async () => { resolveSlow({ id: 'cart1', version: 4, title: 'stale' }); });

    expect(result.current.data.version).toBe(5);
    expect(result.current.data.title).toBe('fresh');
  });

  it('stops polling on 401 and keeps the error', async () => {
    const fetcher = vi.fn().mockRejectedValue({ status: 401, code: 'AUTH_REQUIRED' });
    const { result } = renderHook(() => usePolling(fetcher, { interval: 5 }));
    await waitFor(() => expect(result.current.error?.code).toBe('AUTH_REQUIRED'));
    await new Promise((r) => setTimeout(r, 40));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('keeps the last good data and retries after a network failure', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ version: 1 })
      .mockRejectedValueOnce({ status: 0, code: 'NETWORK_ERROR' })
      .mockResolvedValue({ version: 2 });
    const { result } = renderHook(() => usePolling(fetcher, { interval: 5 }));
    const seen = [];
    await waitFor(() => {
      seen.push([result.current.data?.version, result.current.error?.code]);
      expect(result.current.data?.version).toBe(2);
    }, { timeout: 2000, interval: 1 });
    // While the failure was showing, the last good cart stayed on screen.
    expect(seen.filter(([, code]) => code === 'NETWORK_ERROR').every(([v]) => v === 1)).toBe(true);
    expect(fetcher.mock.calls.length).toBeGreaterThanOrEqual(3); // polling continues after recovery
    expect(result.current.error).toBeNull();
  });
});
