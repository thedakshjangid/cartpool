import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_BACKOFF_MS, POLL_INTERVAL_MS } from '../config';

/**
 * Polls `fetcher` every `interval` ms.
 * - Responses carrying an older `version` than what we already show are ignored
 *   (a slow poll must never undo a newer mutation result).
 * - Network/server errors back off exponentially up to MAX_BACKOFF_MS.
 * - 401 stops polling (the auth layer handles the redirect).
 * - `apply(next)` lets mutations push their fresh cart into the same state.
 */
export function usePolling(fetcher, { interval = POLL_INTERVAL_MS, enabled = true, stopWhen } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const latest = useRef(null);
  const failures = useRef(0);
  const fetcherRef = useRef(fetcher);
  const stopRef = useRef(stopWhen);
  const timer = useRef(null);
  const stopped = useRef(false);
  const pollRef = useRef(null);

  useEffect(() => {
    fetcherRef.current = fetcher;
    stopRef.current = stopWhen;
  });

  const apply = useCallback((next, receivedAt = Date.now()) => {
    if (!next) return false;
    const current = latest.current;
    if (current && typeof next.version === 'number' && typeof current.version === 'number' && next.version < current.version) {
      return false; // stale response: keep what we have
    }
    const stamped = { ...next, receivedAt };
    latest.current = stamped;
    setData(stamped);
    setError(null);
    return true;
  }, []);

  const poll = useCallback(async () => {
    clearTimeout(timer.current);
    try {
      const next = await fetcherRef.current();
      apply(next);
      failures.current = 0;
    } catch (err) {
      setError(err);
      if (err?.status === 401) {
        stopped.current = true;
        return;
      }
      // 4xx other than 401 (e.g. 403/404) won't fix themselves: stop polling.
      if (err?.status >= 400 && err?.status < 500) {
        stopped.current = true;
        return;
      }
      failures.current += 1;
    } finally {
      setLoading(false);
    }
    if (stopped.current || stopRef.current?.(latest.current)) return;
    const wait = failures.current ? Math.min(interval * 2 ** failures.current, MAX_BACKOFF_MS) : interval;
    timer.current = setTimeout(() => pollRef.current?.(), wait);
  }, [apply, interval]);

  useEffect(() => {
    pollRef.current = poll;
  }, [poll]);

  useEffect(() => {
    if (!enabled) return undefined;
    stopped.current = false;
    timer.current = setTimeout(() => pollRef.current?.(), 0);
    // Refresh immediately when the tab becomes visible or the network returns.
    const wake = () => {
      if (document.visibilityState === 'visible' && !stopped.current) {
        failures.current = 0;
        poll();
      }
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      stopped.current = true;
      clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
    };
  }, [enabled, poll]);

  const refresh = useCallback(() => {
    stopped.current = false;
    failures.current = 0;
    return poll();
  }, [poll]);

  return { data, error, loading, apply, refresh };
}
