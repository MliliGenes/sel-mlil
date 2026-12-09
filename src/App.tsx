import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Hero from './components/Hero';
import Statement from './components/Statement';
import Marquee from './components/Marquee';
import Projects from './components/Projects';
import Experience from './components/Experience';
import Footer from './components/Footer';
import Cursor from './components/Cursor';
import ProgressBar from './components/ProgressBar';
import Atmosphere from './components/Atmosphere';
import Grain from './components/Grain';
import { usePortfolioMotion } from './hooks/usePortfolioMotion';
import { useSideReveal } from './hooks/useSideReveal';
import SmoothScroll from './components/SmoothScroll';
import PortfolioLoader from './components/PortfolioLoader';
import { scheduleScrollTriggerRefresh } from './lib/scroll-trigger-refresh';

export default function App() {
  const root = useRef<HTMLDivElement>(null);
  const initialAnchorHandled = useRef(false);
  const [assetsReady, setAssetsReady] = useState(false);
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [pageInteractive, setPageInteractive] = useState(false);
  usePortfolioMotion(root, assetsReady);
  useSideReveal(root, assetsReady);
  const markAssetsReady = useCallback(() => setAssetsReady(true), []);
  const finishLoading = useCallback(() => {
    setPageInteractive(true);
    setLoaderVisible(false);
  }, []);
  useLayoutEffect(() => {
    if (assetsReady) scheduleScrollTriggerRefresh();
  }, [assetsReady]);
  useEffect(() => {
    if (!assetsReady || initialAnchorHandled.current) return;
    const hash = window.location.hash.slice(1);
    if (!['top', 'about', 'main', 'closing'].includes(hash)) return;
    const target = document.getElementById(hash);
    if (!target) return;
    initialAnchorHandled.current = true;
    let firstFrame = 0;
    let secondFrame = 0;
    firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [assetsReady]);
  return (
    <SmoothScroll>
      <>
        <div ref={root} inert={!pageInteractive}>
          <Atmosphere />
          <a className="skip-link label" href="#main">Skip to content</a>
          <ProgressBar />
          <div className="page-content">
            <Hero />
            <main id="main" tabIndex={-1}>
              <Statement />
              <Marquee />
              <Projects assetsReady={assetsReady} />
              <Experience assetsReady={assetsReady} />
            </main>
            <Footer />
          </div>
          <Grain />
          <Cursor />
        </div>
        {loaderVisible && <PortfolioLoader onAssetsReady={markAssetsReady} onComplete={finishLoading} />}
      </>
    </SmoothScroll>
  );
}
