import { lazy, Suspense, useLayoutEffect, useRef } from 'react';
import { isDemo } from './lib/supabase';
import { useRoute } from './lib/route';
import { gsap, reducedMotion, scrollTop, ScrollTrigger } from './lib/motion';
import Home from './home/Home.jsx';

// Each area is its own bundle, so staff on mobile data never download the supervisor dashboard.
const FormPage = lazy(() => import('./form/FormPage.jsx'));
const Dashboard = lazy(() => import('./dashboard/Dashboard.jsx'));

/** Fades the new screen in from slightly below whenever the area changes (one calm transition, skipped with reduced motion). */
function Screen({ id, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    scrollTop();
    if (reducedMotion() || !ref.current) return;
    const tw = gsap.fromTo(ref.current, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity',
      onComplete: () => ScrollTrigger.refresh() });
    return () => tw.kill();
  }, [id]);
  return <div ref={ref} className="screen">{children}</div>;
}

export default function App() {
  const route = useRoute();
  const area = route.name === 'new' ? 'new' : route.name === 'dashboard' ? 'dashboard' : 'home';
  return (
    <>
      {isDemo && <div className="demo-badge" role="status">PREVIEW · DEMO DATA</div>}
      <Suspense fallback={<div className="boot" aria-busy="true" />}>
        <Screen id={area} key={area}>
          {area === 'new' ? <FormPage preset={route.search.get('type')} />
            : area === 'dashboard' ? <Dashboard page={route.sub} />
            : <Home />}
        </Screen>
      </Suspense>
    </>
  );
}
