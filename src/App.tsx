import { useRef } from 'react';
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

export default function App() {
  const root = useRef<HTMLDivElement>(null);
  usePortfolioMotion(root);
  return (
    <div ref={root}>
      <Atmosphere />
      <a className="skip-link label" href="#main">Skip to content</a>
      <ProgressBar />
      <div className="page-content">
      <Hero />
      <main id="main" tabIndex={-1}>
        <Statement />
        <Marquee />
        <Projects />
        <Experience />
      </main>
      <Footer />
      </div>
      <Grain />
      <Cursor />
    </div>
  );
}
