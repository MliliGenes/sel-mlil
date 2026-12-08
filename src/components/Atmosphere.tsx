import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { gsap, ScrollTrigger, motion } from '../lib/motion';

const Dither = lazy(() => import('./Dither'));

class BackgroundFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

type Appearance = { wave: string; background: string; palette: string[]; pixelSize: number; reduced: boolean };

function readAppearance(): Appearance {
  const css = getComputedStyle(document.documentElement);
  const wave = css.getPropertyValue('--fx-wave').trim();
  const background = css.getPropertyValue('--bg').trim();
  const channel = (hex: string, index: number) => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
  // Explicit four-color palette bounds the output; colorNum alone quantizes
  // linear RGB and can overshoot the intended dark wave color upstream.
  const palette = [0, 1 / 3, 2 / 3, 1].map(t => `rgb(${[0, 1, 2].map(i => Math.round(channel(background, i) * (1 - t) + channel(wave, i) * t)).join(',')})`);
  const device = navigator as Navigator & { deviceMemory?: number };
  const lowPower = (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) || (device.deviceMemory !== undefined && device.deviceMemory <= 4);
  return { wave, background, palette, pixelSize: matchMedia('(pointer: coarse)').matches || lowPower ? 4 : 3, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };
}

export default function Atmosphere() {
  const layer = useRef<HTMLDivElement>(null);
  const [appearance, setAppearance] = useState<Appearance | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const update = () => setAppearance(readAppearance());
    // The lazy module is requested only after the first paint.
    const idle = window.requestIdleCallback ? window.requestIdleCallback(update, { timeout: 1000 }) : window.setTimeout(update, 1);
    const queries = ['(prefers-color-scheme: light)', '(prefers-reduced-motion: reduce)', '(pointer: coarse)'].map(query => matchMedia(query));
    queries.forEach(query => query.addEventListener('change', update));
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle); else clearTimeout(idle);
      queries.forEach(query => query.removeEventListener('change', update));
    };
  }, []);

  useLayoutEffect(() => {
    const element = layer.current;
    if (!element) return;
    let active = true;
    let wasPaused = false;
    const readPaused = () => {
      const opacity = Number.parseFloat(element.style.opacity);
      return Number.isFinite(opacity) && opacity <= 0.05;
    };
    wasPaused = readPaused();
    setPaused(wasPaused);
    const observer = new MutationObserver(() => {
      const next = readPaused();
      if (next !== wasPaused) { wasPaused = next; setPaused(next); }
    });
    observer.observe(element, { attributes: true, attributeFilter: ['style'] });
    const context = gsap.context(() => {
      gsap.matchMedia().add({ reduced: '(prefers-reduced-motion: reduce)', full: '(prefers-reduced-motion: no-preference)' }, ({ conditions }) => {
        const css = getComputedStyle(document.documentElement);
        const opacity = (name: string) => Number(css.getPropertyValue(`--fx-opacity-${name}`));
        const sections = [
          { selector: '#about', name: 'about' }, { selector: '.marquee', name: 'marquee' },
          { selector: '#projects', name: 'card' },
          { selector: '#checkpoints', name: 'checkpoints' },
          { selector: '.closing', name: 'closing' },
        ];
        // Timeline seconds represent scroll pixels. Rebuild after resize/fonts
        // so long bio/project sections keep their own quiet opacity plateau.
        const timeline = gsap.timeline({ paused: true });
        const rebuild = () => {
          timeline.clear().set(element, { opacity: opacity('hero') }, 0);
          let lastEnd = 0;
          sections.forEach(section => {
            const target = document.querySelector<HTMLElement>(section.selector);
            if (!target) return;
            const top = target.getBoundingClientRect().top + window.scrollY;
            const start = Math.max(lastEnd, top - window.innerHeight * 0.75);
            const end = Math.max(start + 1, top);
            timeline.to(element, { opacity: opacity(section.name), duration: end - start, ease: 'none' }, start);
            lastEnd = end;
          });
          const max = Math.max(1, ScrollTrigger.maxScroll(window));
          timeline.set({}, {}, Math.max(lastEnd, max));
        };
        rebuild();
        const trigger = ScrollTrigger.create({
          start: 0, end: 'max', animation: timeline, scrub: conditions?.reduced ? true : motion.progressScrub,
          onRefreshInit: rebuild,
        });
        return () => trigger.kill();
      });
    });
    void document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh(); });
    return () => { active = false; observer.disconnect(); context.revert(); };
  }, []);

  return <div ref={layer} className="ambient-layer" data-render-paused={paused ? 'true' : 'false'} aria-hidden="true">
    {appearance && <BackgroundFallback><Suspense fallback={null}>
      <Dither waveColor={appearance.wave} backgroundColor={appearance.background} palette={appearance.palette}
        colorNum={4} pixelSize={appearance.pixelSize} waveSpeed={0.015} waveAmplitude={0.18} waveFrequency={3}
        mouseRadius={0.3} mouseStrength={0.5} mouseEffect="erase" enableMouseInteraction={!appearance.reduced}
        disableAnimation={appearance.reduced} paused={paused} ditherMode="bayer" intro={false} clickRipple={false} trail={0.2} />
    </Suspense></BackgroundFallback>}
  </div>;
}
