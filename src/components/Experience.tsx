import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { checkpoints, type Checkpoint } from '../data/checkpoints';
import { gsap, ScrollTrigger } from '../lib/motion';
import { useLenis } from '../lib/lenis-context';
import { buildFrames, buildStations, galleryLayout, stationIndexAtProgress, type OrderedStation } from '../lib/gallery-model';
import { focusAnchorTarget, isPlainPrimaryClick } from '../lib/scroll-links';

const CheckpointHall = lazy(() => import('./CheckpointHall'));

class HallChunkBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const pinQuery = '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const easeOut = (value: number) => 1 - Math.pow(2, -10 * value);
type Station = OrderedStation<Checkpoint>;
const stations: Station[] = buildStations(checkpoints);
const frames = buildFrames(stations);
const endRunUnits = galleryLayout.endRunUnits;

function CheckpointCard({ station, index, count, nextStation, active }: { station: Station; index: number; count: number; nextStation?: Station; active: boolean }) {
  return <li id={station.slug} className={`checkpoint-card checkpoint-card-${station.side}${active ? ' is-active' : ''}`} aria-current={active ? 'step' : undefined}>
    <div className="checkpoint-zone checkpoint-zone-title">
      <span className="label checkpoint-index">{String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
      <h3 className="display checkpoint-title">{station.title}</h3>
    </div>
    <div className="checkpoint-zone checkpoint-zone-dates">
      <p className="display checkpoint-date">{station.dateRange}</p>
      <p className="label checkpoint-org">{station.organization}</p>
      <p className="label checkpoint-type">{station.type}</p>
    </div>
    <div className="checkpoint-zone checkpoint-zone-description">
      <p className="checkpoint-summary">{station.summary}</p>
      <ul className="checkpoint-details">{station.details.map(detail => <li key={detail}>{detail}</li>)}</ul>
    </div>
    <div className="checkpoint-zone checkpoint-zone-actions">
      {station.techSkills.length > 0 && <ul className="label tags checkpoint-tags" aria-label="Skills">{station.techSkills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
      {station.link && <a className="label text-link checkpoint-link" href={station.link} target="_blank" rel="noopener noreferrer">OPEN LINK <span aria-hidden="true">↗</span></a>}
          <a className="label checkpoint-next" href={nextStation ? `#${nextStation.slug}` : '#closing'}>{nextStation ? <>NEXT: {nextStation.year} <span aria-hidden="true">↓</span></> : <>CONTINUE <span aria-hidden="true">↓</span></>}</a>
    </div>
    <span className="sr-only">Station {index + 1} of {count}</span>
  </li>;
}

export default function Experience({ assetsReady }: { assetsReady: boolean }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<ReturnType<typeof gsap.matchMedia> | null>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const initialHashHandled = useRef(false);
  const progress = useRef(0);
  const lenis = useLenis();
  const [pinned, setPinned] = useState(() => matchMedia(pinQuery).matches);
  const [hallStarted, setHallStarted] = useState(false);
  const [hallRequested, setHallRequested] = useState(false);
  const [hallFailed, setHallFailed] = useState(false);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const orderedStations = stations;
  const usePinned = pinned && !hallFailed;
  const failHall = useCallback(() => {
    // Unpin before React removes the pinned stage; otherwise its wrapper is not
    // the DOM parent React expects during the fallback reconciliation.
    mediaRef.current?.revert();
    mediaRef.current = null;
    setHallFailed(true);
  }, []);

  useEffect(() => {
    const query = matchMedia(pinQuery);
    const update = () => setPinned(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const pinStage = stage.current;
    if (!usePinned || !pinStage || !hallStarted || hallRequested) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setHallRequested(true);
        observer.disconnect();
      }
    }, { rootMargin: '700px 0px' });
    observer.observe(pinStage);
    return () => observer.disconnect();
  }, [hallRequested, hallStarted, usePinned]);

  useEffect(() => {
    if (!assetsReady || usePinned || initialHashHandled.current) return;
    const index = orderedStations.findIndex(station => `#${station.slug}` === window.location.hash);
    const isSectionAnchor = window.location.hash === '#checkpoints';
    if (index < 0 && !isSectionAnchor) return;
    initialHashHandled.current = true;
    let firstFrame = 0;
    let secondFrame = 0;
    firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const target = document.getElementById(index >= 0 ? orderedStations[index].slug : 'checkpoints');
        target?.scrollIntoView({ block: 'start' });
      });
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [assetsReady, orderedStations, usePinned]);

  useLayoutEffect(() => {
    const section = root.current; const pinStage = stage.current; const progressFill = fill.current;
    if (!section || !pinStage || !progressFill || !assetsReady || !usePinned || !lenis) return;
    let trigger: ScrollTrigger | undefined;
    const terminalWash = pinStage.querySelector<HTMLElement>('.checkpoint-terminal-wash');
    const progressNav = pinStage.querySelector<HTMLElement>('.checkpoint-progress');
    const cards = Array.from(pinStage.querySelectorAll<HTMLElement>('.checkpoint-card'));
    const zonesByCard = cards.map(card => Array.from(card.querySelectorAll<HTMLElement>('.checkpoint-zone')));
    const markers = Array.from(pinStage.querySelectorAll<HTMLAnchorElement>('[data-checkpoint-marker]'));
    const zoneSides = ['left', 'right', 'left', 'right'] as const;
    let lastStationIndex = -1;
    let lastMarkerIndex = -1;
    let lastStationVisible = false;
    const motionTokens = getComputedStyle(document.documentElement);
    const enterScale = Number.parseFloat(motionTokens.getPropertyValue('--enter-scale')) || 0.88;
    const exitScale = Number.parseFloat(motionTokens.getPropertyValue('--exit-scale')) || 0.94;
    const exitOpacity = Number.parseFloat(motionTokens.getPropertyValue('--exit-opacity')) || 0.5;
    const enterXToken = motionTokens.getPropertyValue('--enter-x').trim() || '10vw';
    const enterX = Number.parseFloat(enterXToken) * (enterXToken.endsWith('vw') ? window.innerWidth / 100 : 1);
    const enterOpacity = Number.parseFloat(motionTokens.getPropertyValue('--enter-opacity')) || 0;
    const zoneWindows = [[0.3, 0.42], [0.36, 0.48], [0.42, 0.56], [0.5, 0.64]] as const;
    const exitWindows = [[0.805, 0.85], [0.77, 0.815], [0.735, 0.78], [0.7, 0.745]] as const;
    const anchorProgress = 0.575;
    const clamp = (value: number) => Math.max(0, Math.min(1, value));
    const zoneOffsets = zoneSides.map(side => side === 'left' ? -enterX : enterX);
    const hideStation = (index: number) => zonesByCard[index]?.forEach((zone, zoneIndex) => {
      const side = zoneSides[zoneIndex];
      zone.inert = true;
      gsap.set(zone, {
        opacity: 0,
        x: zoneOffsets[zoneIndex],
        scale: enterScale,
        pointerEvents: 'none',
        transformOrigin: side === 'left' ? 'left center' : 'right center',
      });
    });
    // Hidden station controls must not become keyboard targets before the first
    // ScrollTrigger update establishes the active station.
    zonesByCard.forEach((_, index) => hideStation(index));
    const stationScroll = () => {
      const value = getComputedStyle(pinStage).getPropertyValue('--station-scroll').trim() || '100vh';
      const amount = Number.parseFloat(value) || 100;
      if (value.endsWith('svh') || value.endsWith('dvh') || value.endsWith('vh')) return window.innerHeight * amount / 100;
      if (value.endsWith('px')) return amount;
      if (value.endsWith('rem')) return amount * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      return window.innerHeight;
    };
    const pinScrollLength = () => stationScroll() * (orderedStations.length + endRunUnits);
    const stationOffset = (index: number) => trigger ? trigger.start + (index + anchorProgress) * stationScroll() : undefined;
    const goTo = (index: number, duration = 0.8, onComplete?: () => void) => {
      const y = stationOffset(index);
      if (y !== undefined) lenis.scrollTo(y, { duration, immediate: duration === 0, easing: easeOut, force: true, onComplete: () => { activeRef.current = index; setActive(index); onComplete?.(); } });
    };
    const onClick = (event: MouseEvent) => {
      if (!isPlainPrimaryClick(event)) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#cp-"], a[href="#closing"]') : null;
      if (!anchor) return;
      if (anchor.getAttribute('href') === '#closing') {
        event.preventDefault();
        window.history.replaceState(null, '', '#closing');
        const closing = document.querySelector<HTMLElement>('.closing');
        if (closing) lenis.scrollTo(closing, { duration: 0.8, easing: easeOut, force: true, onComplete: () => focusAnchorTarget(closing) });
        return;
      }
      const index = orderedStations.findIndex(station => `#${station.slug}` === anchor.getAttribute('href'));
      if (index < 0) return;
      event.preventDefault(); window.history.replaceState(null, '', `#${orderedStations[index].slug}`); goTo(index, 0.8, () => focusAnchorTarget(cards[index]));
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('.checkpoint-card') : null;
      if (!target) return;
      const index = cards.indexOf(target);
      if (index !== activeRef.current) goTo(index, 0.4);
    };
    section.addEventListener('click', onClick); section.addEventListener('focusin', onFocus);

    const syncStations = (position: number) => {
      const totalUnits = orderedStations.length + endRunUnits;
      const bounded = Math.max(0, Math.min(totalUnits, position));
      const endProgress = clamp((bounded - orderedStations.length) / endRunUnits);
      const washProgress = clamp((endProgress - 0.15) / 0.85);
      const washOpacity = washProgress * washProgress;
      const activeIndex = stationIndexAtProgress(bounded, orderedStations.length);
      const local = bounded - activeIndex;
      if (terminalWash) gsap.set(terminalWash, { opacity: washOpacity });
      if (progressNav) progressNav.inert = washOpacity >= 0.99;
      if (activeIndex !== activeRef.current) { activeRef.current = activeIndex; setActive(activeIndex); }
      if (activeIndex !== lastMarkerIndex) {
        markers[lastMarkerIndex]?.removeAttribute('aria-current');
        markers[activeIndex]?.setAttribute('aria-current', 'step');
        lastMarkerIndex = activeIndex;
      }
      if (activeIndex !== lastStationIndex) {
        if (lastStationVisible) hideStation(lastStationIndex);
        lastStationIndex = activeIndex;
        lastStationVisible = false;
      }

      if (local < 0 || local >= 1) {
        if (lastStationVisible) hideStation(activeIndex);
        lastStationVisible = false;
      } else {
        lastStationVisible = true;
        zonesByCard[activeIndex]?.forEach((zone, zoneIndex) => {
          const side = zoneSides[zoneIndex];
          const offset = zoneOffsets[zoneIndex];
          let zoneOpacity = 0;
          let zoneScale = enterScale;
          let zoneX = offset;
          let clickable = false;

          const [from, requestedEnd] = zoneWindows[zoneIndex];
          // The final zone settles at the hold midpoint so station anchors show the complete Z.
          const to = zoneIndex === 3 ? Math.min(requestedEnd, anchorProgress) : requestedEnd;
          if (local >= from && local < to) {
            const enterProgress = clamp((local - from) / (to - from));
            const easedEnter = 1 - Math.pow(1 - enterProgress, 2);
            zoneOpacity = enterOpacity + (1 - enterOpacity) * easedEnter;
            zoneScale = enterScale + (1 - enterScale) * easedEnter;
            zoneX = offset * (1 - easedEnter);
          } else if (local >= to && local < 0.7) {
            zoneOpacity = 1; zoneScale = 1; zoneX = 0;
            clickable = true;
          } else if (local >= 0.7 && local < 0.85) {
            const [exitStart, exitEnd] = exitWindows[zoneIndex];
            if (local < exitStart) {
              zoneOpacity = 1; zoneScale = 1; zoneX = 0;
            } else if (local < exitEnd) {
              const exitProgress = clamp((local - exitStart) / (exitEnd - exitStart));
              if (exitProgress < 0.5) {
                const easedExit = (exitProgress * 2) ** 2;
                zoneOpacity = 1 + (exitOpacity - 1) * easedExit;
                zoneScale = 1 + (exitScale - 1) * easedExit;
                zoneX = offset * easedExit;
              } else {
                const easedFade = ((exitProgress - 0.5) * 2) ** 2;
                zoneOpacity = exitOpacity * (1 - easedFade);
                zoneScale = exitScale;
                zoneX = offset;
              }
            }
          }

          zone.inert = !clickable;
          gsap.set(zone, { opacity: zoneOpacity, x: zoneX, scale: zoneScale, pointerEvents: clickable ? 'auto' : 'none', transformOrigin: side === 'left' ? 'left center' : 'right center' });
        });
      }
      gsap.set(progressFill, { scaleX: Math.max(0, Math.min(1, bounded / totalUnits)) });
    };

    const media = gsap.matchMedia();
    mediaRef.current = media;
    media.add(pinQuery, () => {
      const timeline = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        trigger: pinStage, start: 'top top', end: () => `+=${pinScrollLength()}`,
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onEnter: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
        onEnterBack: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
        onRefresh: self => {
          progress.current = self.progress * (orderedStations.length + endRunUnits);
          syncStations(progress.current);
        },
        onLeave: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
        onLeaveBack: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
      } });
      timeline.to(progress, { current: orderedStations.length + endRunUnits, duration: orderedStations.length + endRunUnits, onUpdate: () => syncStations(progress.current) }, 0);
      trigger = timeline.scrollTrigger;
      return () => { timeline.kill(); trigger = undefined; zonesByCard.flat().forEach(zone => { zone.inert = false; gsap.set(zone, { clearProps: 'opacity,transform,pointerEvents,transformOrigin' }); }); if (terminalWash) gsap.set(terminalWash, { clearProps: 'opacity' }); if (progressNav) progressNav.inert = false; const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { clearProps: 'opacity' }); };
    }, section);

    const loadHash = () => {
      if (initialHashHandled.current) return;
      const index = orderedStations.findIndex(station => `#${station.slug}` === window.location.hash);
      const isSectionAnchor = window.location.hash === '#checkpoints';
      if (index < 0 && !isSectionAnchor) return;
      initialHashHandled.current = true;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (index >= 0) goTo(index, 0);
        else lenis.scrollTo(section, { duration: 0, immediate: true, force: true });
      }));
    };
    loadHash();
    return () => {
      media.revert();
      if (mediaRef.current === media) mediaRef.current = null;
      section.removeEventListener('click', onClick); section.removeEventListener('focusin', onFocus);
    };
  }, [assetsReady, lenis, orderedStations, usePinned]);

  const renderCards = (isPinned: boolean) => <ol className={isPinned ? 'checkpoint-cards checkpoint-cards-pinned' : 'checkpoint-cards checkpoint-cards-stacked'}>
    {orderedStations.map((station, index) => <CheckpointCard key={station.id} station={station} index={index} count={orderedStations.length} nextStation={orderedStations[index + 1]} active={isPinned && active === index} />)}
  </ol>;

  return <>
    {usePinned && <div className="checkpoint-approach section-pad"><h2 id="checkpoints-heading" className="label section-label">03 / Checkpoints</h2></div>}
    <section ref={root} className={`checkpoints-section${usePinned ? ' is-pinned' : ' is-stacked'}`} id="checkpoints" aria-labelledby="checkpoints-heading">
      {!usePinned && <h2 id="checkpoints-heading" className="label section-label">03 / Checkpoints</h2>}
      {usePinned ? <>
      <div ref={stage} className="checkpoint-stage" aria-label="Checkpoint gallery">
        {!hallStarted && <button className="label checkpoint-start" type="button" onClick={() => setHallStarted(true)}>ENTER GALLERY ↓</button>}
        {hallRequested && <HallChunkBoundary onFailure={failHall}>
          <Suspense fallback={null}>
            <CheckpointHall stageRef={stage} progress={progress} frames={frames} onFailure={failHall} />
          </Suspense>
        </HallChunkBoundary>}
        <div className="checkpoint-vignette" aria-hidden="true" />
        <div className="checkpoint-terminal-wash" aria-hidden="true" />
        <a className="label skip-checkpoints" href="#closing">Skip checkpoints ↓</a>
        {renderCards(true)}
        <nav className="checkpoint-progress label" aria-label="Checkpoint stations">
          <div className="checkpoint-progress-line"><span ref={fill} /></div>
          <div className="checkpoint-markers">{orderedStations.map((station, index) => <a key={station.id} data-checkpoint-marker href={`#${station.slug}`} aria-label={`Station ${String(index + 1).padStart(2, '0')}, ${station.year}: ${station.title}`}><span className="checkpoint-marker-number">{String(index + 1).padStart(2, '0')}</span><span className="checkpoint-marker-year">{station.year}</span></a>)}</div>
        </nav>
      </div>
      </> : renderCards(false)}
    </section>
  </>;
}
