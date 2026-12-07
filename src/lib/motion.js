import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
/** True when the visitor asked the system for less motion: every effect then shows its final state at once. */
export const reducedMotion = () => query.matches;

let lenis = null;

/** Smooth scroll (Lenis) driven by GSAP's own ticker, so scrolling and animations share one clock. */
export function initMotion() {
  if (lenis || reducedMotion()) return;
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/** Scroll to the top of the page through Lenis when it is running (instant otherwise). */
export const scrollTop = () => (lenis ? lenis.scrollTo(0, { immediate: reducedMotion() }) : window.scrollTo(0, 0));

export { gsap, ScrollTrigger };
