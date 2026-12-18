import { useEffect, useState } from 'react';

const reducedMotion = () =>
  typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Animates a number from 0 to `value`. Shows the value straight away when the
// user prefers reduced motion, and in tests.
export function useCountUp(value, durationMs = 900) {
  const animate = Boolean(value) && import.meta.env.MODE !== 'test' && !reducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!animate) return undefined;
    let frame;
    const start = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - start) / durationMs);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, value, durationMs]);
  return animate ? shown : value;
}
