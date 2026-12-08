import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { checkpoints, type Checkpoint } from '../data/checkpoints';
import { gsap, ScrollTrigger } from '../lib/motion';
import { useLenis } from '../lib/lenis-context';

const pinQuery = '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const easeOut = (value: number) => 1 - Math.pow(2, -10 * value);

function startDate(value: string) {
  const match = value.match(/^(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+)?(\d{4})/i);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  return Number(match[2]) * 12 + Math.max(0, months.indexOf((match[1] ?? 'Jan').toLowerCase()));
}

function slug(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

type Station = Checkpoint & { slug: string; year: string; side: 'left' | 'right' };
const stations: Station[] = checkpoints.map((checkpoint, sourceOrder) => ({ checkpoint, sourceOrder }))
  .sort((a, b) => startDate(a.checkpoint.dateRange) - startDate(b.checkpoint.dateRange) || a.sourceOrder - b.sourceOrder)
  .map(({ checkpoint }, order) => ({ ...checkpoint, slug: `cp-${slug(checkpoint.title)}`, year: String(startDate(checkpoint.dateRange) / 12 | 0), side: order % 2 === 0 ? 'left' : 'right' }));

function parseColor(value: string) {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return [0, 0, 0];
  context.fillStyle = value;
  const match = context.fillStyle.match(/\d+/g);
  return match ? match.slice(0, 3).map(Number) : [0, 0, 0];
}

type Wall = { color: number; station?: number };

function CorridorCanvas({ stageRef, progress, opacity }: { stageRef: MutableRefObject<HTMLDivElement | null>; progress: MutableRefObject<number>; opacity: MutableRefObject<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    const stage = stageRef.current;
    if (!canvas || !ctx || !stage) return;
    let visible = false;
    let dirty = true;
    let yaw = 0;
    let targetYaw = 0;
    let width = 320;
    let height = 180;
    let slowFrames = 0;
    let fastFrames = 0;
    let lastProgress = -1;
    let colors = { bg: [10, 10, 10], fg: [242, 242, 240], mu: [138, 138, 134], ln: [34, 34, 34] };
    const textures: HTMLCanvasElement[] = [];
    const readColors = () => {
      const css = getComputedStyle(document.documentElement);
      colors = {
        bg: parseColor(css.getPropertyValue('--bg')),
        fg: parseColor(css.getPropertyValue('--fg')),
        mu: parseColor(css.getPropertyValue('--mu')),
        ln: parseColor(css.getPropertyValue('--ln')),
      };
      dirty = true;
    };
    const buildTextures = () => {
      textures.length = 0;
      stations.forEach(station => {
        const texture = document.createElement('canvas');
        texture.width = 128; texture.height = 64;
        const textureContext = texture.getContext('2d');
        if (textureContext) {
          textureContext.fillStyle = `rgb(${colors.bg.join(',')})`;
          textureContext.fillRect(0, 0, 128, 64);
          textureContext.fillStyle = `rgb(${colors.fg.join(',')})`;
          textureContext.font = '800 48px Archivo, sans-serif';
          textureContext.textAlign = 'center'; textureContext.textBaseline = 'middle';
          textureContext.fillText(station.year, 64, 33);
          textureContext.strokeStyle = `rgb(${colors.ln.join(',')})`;
          textureContext.lineWidth = 1;
          textureContext.strokeRect(0.5, 0.5, 127, 63);
        }
        textures.push(texture);
      });
      dirty = true;
    };
    const resize = () => {
      const ratio = stage.getBoundingClientRect().width / Math.max(1, stage.getBoundingClientRect().height);
      width = Math.max(320, Math.min(640, Math.round(window.innerWidth / 4)));
      height = Math.max(120, Math.round(width / Math.max(1, ratio)));
      canvas.width = width; canvas.height = height; dirty = true;
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage); resize(); readColors();
    void document.fonts.ready.then(buildTextures);
    const themeQuery = matchMedia('(prefers-color-scheme: light)');
    const themeChanged = () => { readColors(); buildTextures(); };
    themeQuery.addEventListener('change', themeChanged);
    const observer = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; dirty = true; });
    observer.observe(stage);
    const pointer = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const nextYaw = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / Math.max(1, rect.width / 2))) * Math.PI / 45;
      if (Math.abs(nextYaw - targetYaw) > 0.0002) { targetYaw = nextYaw; dirty = true; }
    };
    const leave = () => { if (targetYaw !== 0) { targetYaw = 0; dirty = true; } };
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('blur', leave);

    const map = new Map<string, Wall>();
    const depth = stations.length * 8 + 8;
    for (let z = 0; z <= depth; z++) {
      map.set(`0,${z}`, { color: 1 }); map.set('1,' + z, { color: 1 });
      map.set('3,' + z, { color: 1 }); map.set(`4,${z}`, { color: 1 });
    }
    stations.forEach((station, index) => {
      const z = 3 + index * 8;
      const x = station.side === 'left' ? 0 : 4;
      map.set(`${x},${z}`, { color: 2, station: index });
      map.delete(`${station.side === 'left' ? 1 : 3},${z}`);
      if (station.side === 'left') map.delete(`1,${z}`); else map.delete(`3,${z}`);
    });
    for (let x = 0; x <= 4; x++) map.set(`${x},${depth + 1}`, { color: 3 });
    const draw = () => {
      const began = performance.now();
      const position = Math.max(0, Math.min(stations.length - 1, progress.current * stations.length));
      const segment = Math.floor(position);
      const local = position - segment;
      const dwell = 0.4;
      const travel = local <= dwell ? 0 : (local - dwell) / (1 - dwell);
      const easedTravel = travel < 0.5 ? 2 * travel * travel : 1 - Math.pow(-2 * travel + 2, 2) / 2;
      const cameraZ = 0.5 + segment * 8 + 8 * easedTravel;
      const angle = yaw;
      const bg = colors.bg;
      ctx.fillStyle = `rgb(${bg.join(',')})`; ctx.fillRect(0, 0, width, height);
      const halfHeight = height / 2;
      const tanHalf = Math.tan(Math.PI * 66 / 360);
      const cameraX = 2.5;
      for (let x = 0; x < width; x++) {
        const cameraPlane = (2 * x / width - 1) * tanHalf;
        const rayAngle = angle + Math.atan(cameraPlane);
        const rayX = Math.sin(rayAngle); const rayZ = Math.cos(rayAngle);
        let mapX = Math.floor(cameraX); let mapZ = Math.floor(cameraZ);
        const deltaX = Math.abs(1 / (rayX || 1e-8)); const deltaZ = Math.abs(1 / (rayZ || 1e-8));
        const stepX = rayX < 0 ? -1 : 1; const stepZ = rayZ < 0 ? -1 : 1;
        let sideX = (rayX < 0 ? cameraX - mapX : mapX + 1 - cameraX) * deltaX;
        let sideZ = (rayZ < 0 ? cameraZ - mapZ : mapZ + 1 - cameraZ) * deltaZ;
        let side = 0; let wall: Wall | undefined; let distance = 1;
        for (let step = 0; step < 96; step++) {
          if (sideX < sideZ) { sideX += deltaX; mapX += stepX; side = 0; }
          else { sideZ += deltaZ; mapZ += stepZ; side = 1; }
          wall = map.get(`${mapX},${mapZ}`);
          if (wall) { distance = Math.max(0.2, (side === 0 ? sideX - deltaX : sideZ - deltaZ) * Math.cos(Math.atan(cameraPlane))); break; }
        }
        if (!wall) continue;
        const wallHeight = Math.min(height * 1.7, height / distance);
        const top = Math.max(0, Math.floor(halfHeight - wallHeight / 2));
        const bottom = Math.min(height, Math.ceil(halfHeight + wallHeight / 2));
        const brightness = (wall.color === 3 ? 1.25 : side === 0 ? 0.74 : 0.94) / (1 + distance * 0.075);
        const source = wall.color === 3 ? colors.fg : wall.color === 2 ? colors.mu : colors.ln;
        const fog = Math.min(0.92, distance / (stations.length * 1.25 + 7));
        const rgb = source.map((channel, i) => Math.round(Math.max(0, Math.min(255, channel * brightness * (1 - fog) + bg[i] * fog))));
        ctx.fillStyle = `rgb(${rgb.join(',')})`; ctx.fillRect(x, top, 1, bottom - top);
        const wallCoordinate = side === 0 ? cameraZ + distance * rayZ : cameraX + distance * rayX;
        const texU = ((wallCoordinate % 1) + 1) % 1;
        if (wall.station !== undefined && textures[wall.station]) {
          const sourceX = Math.floor(texU * textures[wall.station].width);
          ctx.globalAlpha = Math.max(0.1, 1 - fog);
          ctx.drawImage(textures[wall.station], sourceX, 0, 1, 64, x, top, 1, bottom - top);
          ctx.globalAlpha = 1;
        } else if (Math.floor(texU * 16) % 8 === 0) {
          ctx.fillStyle = `rgba(${bg.join(',')},0.22)`; ctx.fillRect(x, top, 1, bottom - top);
        }
      }
      const alpha = Math.max(0, Math.min(1, opacity.current));
      if (alpha < 1) { ctx.fillStyle = `rgba(${bg.join(',')},${1 - alpha})`; ctx.fillRect(0, 0, width, height); }
      dirty = false;
      const elapsed = performance.now() - began;
      if (elapsed > 2) { slowFrames++; fastFrames = 0; } else { fastFrames++; slowFrames = Math.max(0, slowFrames - 1); }
      if (slowFrames >= 60 && width > 160) { width = Math.max(160, Math.floor(width * 0.75 / 16) * 16); height = Math.max(90, Math.round(width * stage.clientHeight / Math.max(1, stage.clientWidth))); canvas.width = width; canvas.height = height; slowFrames = 0; dirty = true; }
      else if (fastFrames > 600 && width < Math.min(640, Math.round(window.innerWidth / 4))) { width = Math.min(640, Math.round(width / 0.75 / 16) * 16); height = Math.max(90, Math.round(width * stage.clientHeight / Math.max(1, stage.clientWidth))); canvas.width = width; canvas.height = height; fastFrames = 0; dirty = true; }
    };
    const tick = () => {
      if (Math.abs(progress.current - lastProgress) > 0.0001) { lastProgress = progress.current; dirty = true; }
      const nextYaw = yaw + (targetYaw - yaw) * 0.14;
      if (Math.abs(nextYaw - yaw) > 0.0002) { yaw = nextYaw; dirty = true; }
      if (visible && dirty) draw();
    };
    gsap.ticker.add(tick);
    const mutation = new MutationObserver(readColors);
    mutation.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => {
      gsap.ticker.remove(tick); observer.disconnect(); resizeObserver.disconnect(); mutation.disconnect();
      themeQuery.removeEventListener('change', themeChanged);
      window.removeEventListener('pointermove', pointer); window.removeEventListener('blur', leave);
    };
  }, [stageRef, progress, opacity]);
  return <canvas ref={canvasRef} className="checkpoint-raycaster" aria-hidden="true" />;
}

function CheckpointCard({ station, index, count, active }: { station: Station; index: number; count: number; active: boolean }) {
  return <li id={station.slug} className={`checkpoint-card checkpoint-card-${station.side}${active ? ' is-active' : ''}`} aria-current={active ? 'step' : undefined}>
    <div className="label checkpoint-date"><span>{station.dateRange}</span><span>{station.type}</span></div>
    <h3 className="display checkpoint-title">{station.title}</h3>
    <p className="label checkpoint-org">{station.organization}</p>
    <p>{station.summary}</p>
    <ul className="checkpoint-details">{station.details.map(detail => <li key={detail}>{detail}</li>)}</ul>
    {station.techSkills.length > 0 && <ul className="label tags" aria-label="Skills">{station.techSkills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
    {station.link && <a className="text-link checkpoint-link" href={station.link} target="_blank" rel="noopener noreferrer">{station.organization} <span aria-hidden="true">↗</span></a>}
    <span className="sr-only">Station {index + 1} of {count}</span>
  </li>;
}

export default function Experience() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const progress = useRef(0);
  const opacity = useRef(1);
  const lenis = useLenis();
  const [pinned, setPinned] = useState(() => matchMedia(pinQuery).matches);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const orderedStations = stations;

  useEffect(() => {
    const query = matchMedia(pinQuery);
    const update = () => setPinned(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useLayoutEffect(() => {
    const section = root.current; const pinStage = stage.current; const progressFill = fill.current;
    if (!section || !pinStage || !progressFill || !pinned || !lenis) return;
    let trigger: ScrollTrigger | undefined;
    let hashTimer = 0;
    const cards = Array.from(pinStage.querySelectorAll<HTMLElement>('.checkpoint-card'));
    const markers = Array.from(pinStage.querySelectorAll<HTMLAnchorElement>('[data-checkpoint-marker]'));
    const motionTokens = getComputedStyle(document.documentElement);
    const enterScale = Number.parseFloat(motionTokens.getPropertyValue('--enter-scale')) || 0.88;
    const exitScale = Number.parseFloat(motionTokens.getPropertyValue('--exit-scale')) || 0.94;
    const exitOpacity = Number.parseFloat(motionTokens.getPropertyValue('--exit-opacity')) || 0.5;
    const enterXToken = motionTokens.getPropertyValue('--enter-x').trim() || '10vw';
    const enterX = Number.parseFloat(enterXToken) * (enterXToken.endsWith('vw') ? window.innerWidth / 100 : 1);
    const distance = () => window.innerHeight * 0.7;
    const stationOffset = (index: number) => trigger ? trigger.start + (index * distance() + distance() * 0.2) : undefined;
    const goTo = (index: number, duration = 0.8) => {
      const y = stationOffset(index);
      if (y !== undefined) lenis.scrollTo(y, { duration, immediate: duration === 0, easing: easeOut, force: true, onComplete: () => { activeRef.current = index; setActive(index); } });
    };
    const onClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#cp-"]') : null;
      if (!anchor) return;
      const index = orderedStations.findIndex(station => `#${station.slug}` === anchor.getAttribute('href'));
      if (index < 0) return;
      event.preventDefault(); window.history.replaceState(null, '', `#${orderedStations[index].slug}`); goTo(index);
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('.checkpoint-card') : null;
      if (!target) return;
      const index = cards.indexOf(target);
      if (index !== activeRef.current) goTo(index, 0.4);
    };
    const skip = section.querySelector<HTMLAnchorElement>('.skip-checkpoints');
    const onSkip = (event: MouseEvent) => {
      if (!skip) return;
      event.preventDefault(); lenis.scrollTo(document.querySelector('.closing') as HTMLElement, { duration: 0.8, easing: easeOut, force: true });
    };
    section.addEventListener('click', onClick); section.addEventListener('focusin', onFocus); skip?.addEventListener('click', onSkip);

    const media = gsap.matchMedia();
    media.add(pinQuery, () => {
      const timeline = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        trigger: pinStage, start: 'top top', end: () => `+=${orderedStations.length * distance()}`,
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onEnter: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
        onEnterBack: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
        onUpdate: self => {
          const position = Math.min(orderedStations.length - 0.0001, Math.max(0, self.progress * orderedStations.length));
          progress.current = position / orderedStations.length;
          const activeIndex = Math.min(orderedStations.length - 1, Math.floor(position));
          const local = position - activeIndex;
          const dwell = 0.4;
          const rawTravel = activeIndex < orderedStations.length - 1 && local > dwell ? (local - dwell) / (1 - dwell) : 0;
          const cameraTravel = rawTravel < 0.5 ? 2 * rawTravel * rawTravel : 1 - Math.pow(-2 * rawTravel + 2, 2) / 2;
          const enterProgress = 1 - Math.pow(1 - rawTravel, 2);
          const exitProgress = rawTravel * rawTravel;
          const cameraPosition = activeIndex + cameraTravel;
          cards.forEach((card, index) => {
            const side = orderedStations[index].side;
            const offset = side === 'left' ? -enterX : enterX;
            let cardOpacity = 0;
            let cardScale = enterScale;
            let cardX = offset;
            let clickable = false;
            if (index === activeIndex && rawTravel === 0) {
              cardOpacity = 1; cardScale = 1; cardX = 0; clickable = local < dwell;
            } else if (index === activeIndex && rawTravel > 0) {
              cardOpacity = 1 - (1 - exitOpacity) * exitProgress;
              cardScale = 1 - (1 - exitScale) * exitProgress;
              cardX = 0;
            } else if (index === activeIndex + 1 && rawTravel > 0) {
              cardOpacity = enterProgress;
              cardScale = enterScale + (1 - enterScale) * enterProgress;
              cardX = offset * (1 - enterProgress);
              clickable = enterProgress > 0.99;
            }
            gsap.set(card, { opacity: cardOpacity, x: cardX, scale: cardScale, pointerEvents: clickable ? 'auto' : 'none', transformOrigin: side === 'left' ? 'left center' : 'right center' });
          });
          const nearer = Math.min(orderedStations.length - 1, Math.round(cameraPosition));
          if (nearer !== activeRef.current) { activeRef.current = nearer; setActive(nearer); }
          gsap.set(progressFill, { scaleX: Math.max(0, Math.min(1, position / orderedStations.length)) });
          markers.forEach((marker, index) => { if (index === nearer) marker.setAttribute('aria-current', 'step'); else marker.removeAttribute('aria-current'); });
          opacity.current = self.progress > 0.9 ? 1 - ((self.progress - 0.9) / 0.1) : 1;
          window.clearTimeout(hashTimer);
          hashTimer = window.setTimeout(() => {
            const hash = `#${orderedStations[nearer].slug}`;
            if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
          }, 120);
        },
        onRefresh: () => { if (trigger) progress.current = Math.max(0, Math.min(1, (window.scrollY - trigger.start) / Math.max(1, trigger.end - trigger.start))); },
        onLeave: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
        onLeaveBack: () => { const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { opacity: 0 }); },
      } });
      timeline.to(progress, { current: 1, duration: orderedStations.length }, 0);
      trigger = timeline.scrollTrigger;
      return () => { timeline.kill(); trigger = undefined; cards.forEach(card => gsap.set(card, { clearProps: 'opacity,transform,pointerEvents' })); const dither = document.querySelector<HTMLElement>('.ambient-layer'); if (dither) gsap.set(dither, { clearProps: 'opacity' }); };
    }, section);

    const loadHash = () => {
      const index = orderedStations.findIndex(station => `#${station.slug}` === window.location.hash);
      if (index >= 0) requestAnimationFrame(() => requestAnimationFrame(() => goTo(index, 0)));
    };
    loadHash();
    void document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => {
      media.revert(); section.removeEventListener('click', onClick); section.removeEventListener('focusin', onFocus); skip?.removeEventListener('click', onSkip);
      window.clearTimeout(hashTimer);
    };
  }, [lenis, orderedStations, pinned]);

  const renderCards = (isPinned: boolean) => <ol className={isPinned ? 'checkpoint-cards checkpoint-cards-pinned' : 'checkpoint-cards checkpoint-cards-stacked'}>
    {orderedStations.map((station, index) => <CheckpointCard key={station.id} station={station} index={index} count={orderedStations.length} active={!isPinned || active === index} />)}
  </ol>;

  return <section ref={root} className={`section-pad checkpoints-section${pinned ? ' is-pinned' : ' is-stacked'}`} id="checkpoints" aria-labelledby="checkpoints-heading">
    {pinned ? <div className="checkpoint-approach"><h2 id="checkpoints-heading" className="label section-label">03 / Checkpoints</h2></div> : <h2 id="checkpoints-heading" className="label section-label">03 / Checkpoints</h2>}
    {pinned ? <>
      <div ref={stage} className="checkpoint-stage" aria-label="Checkpoint corridor">
        <CorridorCanvas stageRef={stage} progress={progress} opacity={opacity} />
        <a className="label skip-checkpoints" href="#closing">Skip checkpoints ↓</a>
        <div className="checkpoint-hud label" aria-live="polite"><span>{orderedStations[active]?.year}</span><span>{String(active + 1).padStart(2, '0')} / {String(orderedStations.length).padStart(2, '0')}</span></div>
        {renderCards(true)}
        <nav className="checkpoint-progress label" aria-label="Checkpoint stations">
          <div className="checkpoint-progress-line"><span ref={fill} /></div>
          <div className="checkpoint-markers">{orderedStations.map(station => <a key={station.id} data-checkpoint-marker href={`#${station.slug}`} aria-label={`${station.year}: ${station.title}`}>{station.year}</a>)}</div>
        </nav>
      </div>
      <div className="checkpoint-departure" aria-hidden="true" />
    </> : renderCards(false)}
  </section>;
}
