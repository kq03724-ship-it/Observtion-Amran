import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../lib/motion';

/**
 * Layered blue horizon with a plant skyline, after the Refiq icon: five bands of blue rise into place once on load.
 * Purely decorative (aria-hidden). With reduced motion the layers are simply drawn in place.
 */
export default function Strata({ className = '' }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion() || !ref.current) return;
    const layers = ref.current.querySelectorAll('[data-l]');
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from(layers, { yPercent: 18, opacity: 0, duration: 1.1, stagger: 0.09 })
      .from(ref.current.querySelector('[data-flare]'), { scale: 0, transformOrigin: '50% 100%', duration: 0.6 }, '-=0.4');
    return () => tl.kill();
  }, []);
  return (
    <svg ref={ref} className={`strata ${className}`} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="st-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c6ad8" /><stop offset="1" stopColor="#1d4fb8" /></linearGradient>
        <linearGradient id="st-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a47a6" /><stop offset="1" stopColor="#123a8c" /></linearGradient>
        <linearGradient id="st-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f2f75" /><stop offset="1" stopColor="#0b245c" /></linearGradient>
      </defs>
      {/* plant skyline on the far band */}
      <g data-l fill="#0e2a66" opacity=".85">
        <path d="M0 250 L0 420 L1440 420 L1440 250 Q1200 228 960 246 T480 240 T0 250Z" />
        <rect x="980" y="150" width="14" height="100" /><rect x="1000" y="120" width="10" height="130" />
        <rect x="1030" y="176" width="46" height="70" rx="6" /><rect x="1086" y="160" width="30" height="86" rx="12" />
        <rect x="1124" y="190" width="70" height="56" /><rect x="1200" y="100" width="8" height="146" />
        <rect x="1230" y="170" width="24" height="76" rx="10" /><rect x="1262" y="196" width="60" height="50" />
        <path d="M1206 100 l-12 18 h24z" />
        <rect x="190" y="186" width="12" height="60" /><rect x="214" y="150" width="9" height="96" /><rect x="236" y="196" width="54" height="50" rx="4" />
        <g data-flare><path d="M1004 120 q-10 -16 0 -34 q10 18 0 34z" fill="#f5a524" /></g>
      </g>
      <path data-l d="M0 290 Q240 262 520 284 T1040 280 T1440 270 V420 H0Z" fill="url(#st-c)" />
      <path data-l d="M0 320 Q300 298 640 318 T1440 306 V420 H0Z" fill="url(#st-b)" />
      <path data-l d="M0 352 Q360 330 760 350 T1440 340 V420 H0Z" fill="url(#st-a)" opacity=".9" />
      <path data-l d="M0 384 Q420 366 860 384 T1440 376 V420 H0Z" fill="#f5a524" opacity=".9" />
      <path data-l d="M0 392 Q420 376 860 392 T1440 386 V420 H0Z" fill="#0a1f52" />
    </svg>
  );
}
