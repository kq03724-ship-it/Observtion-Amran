import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion';

/**
 * Words resolve out of a blur one after another (the "Blur Text" effect from React Bits, driven by GSAP).
 * Splits by word, never by letter, so Arabic letters keep their joins. The text itself is untouched.
 */
export default function BlurText({ text, as: Tag = 'span', delay = 0.07, className, ...props }) {
  const ref = useRef(null);
  const words = String(text).split(' ');
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return;
    const spans = ref.current.querySelectorAll('[data-w]');
    const tween = gsap.fromTo(spans,
      { filter: 'blur(10px)', opacity: 0, y: -18 },
      { filter: 'blur(0px)', opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: delay, clearProps: 'filter,transform,opacity' });
    return () => tween.kill();
  }, [text, delay]);
  return (
    <Tag ref={ref} className={className} {...props}>
      {words.map((w, i) => (
        <span key={i}>
          <span data-w style={{ display: 'inline-block', willChange: 'filter, opacity, transform' }}>{w}</span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
