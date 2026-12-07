import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion';

/** A number that counts up by itself (from 0 the first time, then from its previous value). */
export default function CountUp({ value, suffix = '' }) {
  const ref = useRef(null);
  const last = useRef(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) { el.textContent = value + suffix; last.current = value; return; }
    const state = { n: last.current };
    const tween = gsap.to(state, {
      n: value, duration: 1.2, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(state.n) + suffix; },
      onComplete: () => { last.current = value; },
    });
    return () => { tween.kill(); last.current = Math.round(state.n); };
  }, [value]);
  return <b ref={ref}>{value + suffix}</b>;
}
