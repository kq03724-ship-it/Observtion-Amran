import { createElement, useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion';

/** Fades and lifts its content in once, the first time it scrolls into view. */
export default function Reveal({ as = 'div', delay = 0, y = 22, children, ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return;
    const tween = gsap.from(ref.current, {
      y, opacity: 0, duration: 0.8, delay, ease: 'power2.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: ref.current, start: 'top 94%', once: true },
    });
    return () => { tween.scrollTrigger?.kill(); tween.kill(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return createElement(as, { ref, ...props }, children);
}
