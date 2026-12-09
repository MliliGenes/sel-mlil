import { useLayoutEffect, useRef } from 'react';
import { projects } from '../data/projects';
import ProjectThumb from './ProjectThumb';
import { gsap, ScrollTrigger, motion } from '../lib/motion';
import { useLenis } from '../lib/lenis-context';

export default function Projects() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  useLayoutEffect(() => {
    const root = section.current;
    const rail = track.current;
    const fill = progress.current;
    if (!root || !rail || !fill) return;
    let trigger: ScrollTrigger | undefined;
    let hashTimer = 0;
    const revealPanel = new Map<number, () => void>();
    const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-project-panel]'));
    const markers = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-project-marker]'));
    const setActive = (index: number) => {
      const safeIndex = Math.max(0, Math.min(projects.length - 1, index));
      markers.forEach((marker, i) => {
        if (i === safeIndex) marker.setAttribute('aria-current', 'step');
        else marker.removeAttribute('aria-current');
      });
      window.clearTimeout(hashTimer);
      hashTimer = window.setTimeout(() => {
        if (!trigger?.isActive || window.location.hash.startsWith('#cp-') || window.location.hash === '#closing') return;
        const hash = `#${projects[safeIndex].slug}`;
        if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
      }, 100);
    };
    const panelY = (index: number) => {
      if (!trigger) return;
      const expandDistance = window.innerHeight;
      const travel = Math.max(1, rail.scrollWidth - window.innerWidth);
      const cardPhase = expandDistance / (expandDistance + travel);
      const fraction = projects.length > 1 ? index / (projects.length - 1) : 0;
      return trigger.start + cardPhase * (trigger.end - trigger.start) + fraction * (1 - cardPhase) * (trigger.end - trigger.start);
    };
    const goTo = (index: number, duration = 0.8) => {
      const y = panelY(index);
      if (y === undefined) return;
      lenis?.scrollTo(y, { duration, immediate: duration === 0, easing: value => 1 - Math.pow(2, -10 * value), force: true, onComplete: () => { setActive(index); revealPanel.get(index)?.(); } });
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!target) return;
      const hash = target.getAttribute('href')?.slice(1);
      if (!hash) return;
      const projectIndex = projects.findIndex(project => project.slug === hash);
      if (trigger && (projectIndex >= 0 || hash === 'projects')) {
        event.preventDefault();
        goTo(projectIndex >= 0 ? projectIndex : 0);
      } else if (trigger && hash === 'checkpoints' && lenis) {
        const targetSection = document.getElementById('checkpoints');
        if (!targetSection) return;
        event.preventDefault();
        window.history.replaceState(null, '', '#checkpoints');
        lenis.scrollTo(targetSection, { duration: 0.8, easing: value => 1 - Math.pow(2, -10 * value), force: true });
      }
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const panel = target?.closest<HTMLElement>('[data-project-panel]');
      if (!panel || !trigger || !lenis) return;
      const index = panels.indexOf(panel);
      const rect = panel.getBoundingClientRect();
      if (rect.left < 0 || rect.right > window.innerWidth) goTo(index, 0.4);
    };
    document.addEventListener('click', onClick);
    root.addEventListener('focusin', onFocus);
    const refreshAfterImageLoad = () => ScrollTrigger.refresh();
    root.querySelectorAll('img').forEach(image => {
      if (image.complete) return;
      image.addEventListener('load', refreshAfterImageLoad, { once: true });
    });

    const media = gsap.matchMedia();
    media.add({ pin: '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', stacked: '(max-width: 767px), (pointer: coarse), (prefers-reduced-motion: reduce)' }, context => {
      if (!context.conditions?.pin) {
        // Keep normal document navigation and panel order for touch/reduced motion.
        const stackedTriggers = panels.map((panel, index) => ScrollTrigger.create({
          trigger: panel,
          start: 'top center',
          end: 'bottom center',
          onToggle: self => { if (self.isActive) setActive(index); },
          onUpdate: self => gsap.set(fill, { scaleX: Math.max(0, Math.min(1, (index + self.progress) / panels.length)) }),
        }));
        if (window.location.hash) requestAnimationFrame(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'start' }));
        return () => stackedTriggers.forEach(item => item.kill());
      }
      if (!lenis) return;
      const first = panels[0];
      const cardScale = Number.parseFloat(getComputedStyle(first).getPropertyValue('--card-scale')) || 0.52;
      const cardOpacity = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fx-opacity-card')) || 0.7;
      const ambient = document.querySelector<HTMLElement>('.ambient-layer');
      const backdrop = first.querySelector<HTMLElement>('.project-card-backdrop');
      const edge = first.querySelector<HTMLElement>('.project-card-edge');
      const firstLinks = first.querySelectorAll<HTMLAnchorElement>('.project-links a, .project-panel-top a');
      gsap.set(first, { transformOrigin: 'center center' });
      const totalDistance = () => window.innerHeight + Math.max(1, rail.scrollWidth - window.innerWidth);
      const phaseTweens: { card: gsap.core.Tween[]; travel?: gsap.core.Tween; controls?: gsap.core.Tween } = { card: [] };
      const timeline = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: () => `+=${totalDistance()}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onEnter: () => gsap.set(rail, { willChange: 'transform' }),
        onEnterBack: () => gsap.set(rail, { willChange: 'transform' }),
        onLeave: () => gsap.set(rail, { clearProps: 'willChange' }),
        onLeaveBack: () => gsap.set(rail, { clearProps: 'willChange' }),
        onUpdate: self => {
          const cardProgress = Math.min(1, self.progress * totalDistance() / window.innerHeight);
          const cardPhase = window.innerHeight / totalDistance();
          const traveling = self.progress >= cardPhase;
          const index = traveling ? Math.round(((self.progress - cardPhase) / (1 - cardPhase)) * (projects.length - 1)) : 0;
          const expanded = cardProgress >= 0.98;
          if (self.isActive) {
            firstLinks.forEach(link => { link.inert = !expanded; });
            markers.forEach(marker => { marker.inert = !traveling; });
          }
          root.classList.toggle('is-card-phase', !traveling || !expanded);
          setActive(index);
          if (traveling) gsap.set(fill, { scaleX: (self.progress - cardPhase) / (1 - cardPhase) });
        },
        onRefresh: self => { trigger = self; },
        onRefreshInit: () => {
          const viewport = window.innerHeight;
          const travel = Math.max(1, rail.scrollWidth - window.innerWidth);
          phaseTweens.card.forEach(tween => tween.duration(viewport));
          if (phaseTweens.travel) { phaseTweens.travel.duration(travel); phaseTweens.travel.startTime(viewport); }
          if (phaseTweens.controls) { phaseTweens.controls.duration(viewport * 0.1); phaseTweens.controls.startTime(viewport * 0.9); }
          if (timeline.labels.expanded !== undefined) timeline.addLabel('expanded', viewport);
        },
      } });
      const progressStrip = root.querySelector<HTMLElement>('.project-progress');
      const skipLink = root.querySelector<HTMLElement>('.skip-projects');
      timeline.set([progressStrip, skipLink], { opacity: 0 }, 0);
      timeline.fromTo(first, { scale: cardScale }, { scale: 1, duration: window.innerHeight, ease: 'power2.inOut', immediateRender: false }, 0);
      phaseTweens.card.push(timeline.recent() as gsap.core.Tween);
      timeline.fromTo(backdrop, { opacity: 1 }, { opacity: 0, duration: window.innerHeight, immediateRender: false }, 0);
      phaseTweens.card.push(timeline.recent() as gsap.core.Tween);
      timeline.fromTo(edge, { opacity: 1 }, { opacity: 0, duration: window.innerHeight, immediateRender: false }, 0);
      phaseTweens.card.push(timeline.recent() as gsap.core.Tween);
      if (ambient) {
        timeline.fromTo(ambient, { opacity: cardOpacity }, { opacity: 0.12, duration: window.innerHeight, ease: 'power2.inOut', immediateRender: false }, 0);
        phaseTweens.card.push(timeline.recent() as gsap.core.Tween);
      }
      timeline.to([progressStrip, skipLink], { opacity: 1, duration: window.innerHeight * 0.1 }, window.innerHeight * 0.9);
      phaseTweens.controls = timeline.recent() as gsap.core.Tween;
      timeline.addLabel('expanded', window.innerHeight);
      timeline.to(rail, { x: () => -(rail.scrollWidth - window.innerWidth), duration: Math.max(1, rail.scrollWidth - window.innerWidth) }, 'expanded');
      phaseTweens.travel = timeline.recent() as gsap.core.Tween;
      trigger = timeline.scrollTrigger;
      panels.forEach(panel => {
        const title = panel.querySelectorAll<HTMLElement>('.project-title-word-inner');
        const thumb = panel.querySelector<HTMLElement>('.project-thumb-media');
        const content = panel.querySelectorAll<HTMLElement>('.project-summary, .project-details, .project-meta');
        const reveal = gsap.timeline({ paused: true });
        let revealed = false;
        const playReveal = () => {
          if (revealed) return;
          revealed = true;
          reveal.play();
        };
        revealPanel.set(panels.indexOf(panel), playReveal);
        if (title.length) reveal.fromTo(title, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.65, stagger: 0.06, ease: motion.revealEase }, 0);
        if (thumb) reveal.fromTo(thumb, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: motion.revealEase }, 0.12);
        if (content.length) reveal.fromTo(content, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: motion.revealEase }, 0.15);
        ScrollTrigger.create({ trigger: panel, containerAnimation: timeline, start: 'left 75%', once: true, onEnter: playReveal });
        const bounds = panel.getBoundingClientRect();
        const revealLine = window.innerWidth * 0.75;
        if (bounds.top < window.innerHeight && bounds.bottom > 0 && bounds.left < revealLine && bounds.right > revealLine) playReveal();
      });
      // Snap to the nearest project panel once the horizontal travel has begun.
      // Driven through Lenis (not ScrollTrigger snap) so it shares the smooth-scroll clock.
      const SNAP_VELOCITY = 0.5;
      let snapping = false;
      const cardPhase = () => window.innerHeight / totalDistance();
      const panelProgress = (index: number) => {
        const phase = cardPhase();
        const fraction = projects.length > 1 ? index / (projects.length - 1) : 0;
        return phase + fraction * (1 - phase);
      };
      // User input cancels an in-flight snap so the flag can never get stuck.
      const offInput = lenis.on('virtual-scroll', () => { snapping = false; });
      const offScroll = lenis.on('scroll', () => {
        if (!trigger || snapping || Math.abs(lenis.velocity) > SNAP_VELOCITY) return;
        const span = trigger.end - trigger.start;
        if (span <= 0) return;
        const progress = (lenis.scroll - trigger.start) / span;
        const phase = cardPhase();
        if (progress < phase || progress > 1) return;
        const index = Math.round(((progress - phase) / (1 - phase)) * (projects.length - 1));
        const target = trigger.start + panelProgress(index) * span;
        if (Math.abs(target - lenis.scroll) < 4) return;
        snapping = true;
        lenis.scrollTo(target, {
          duration: 0.35,
          easing: value => 1 - Math.pow(3, -10 * value),
          force: true,
          onComplete: () => { snapping = false; setActive(index); revealPanel.get(index)?.(); },
        });
      });
      return () => {
        offInput();
        offScroll();
        trigger = undefined;
        firstLinks.forEach(link => { link.inert = false; });
        markers.forEach(marker => { marker.inert = false; });
        root.classList.remove('is-card-phase');
        gsap.set(rail, { clearProps: 'willChange' });
      };
    }, root);

    const loadHash = () => {
      const index = projects.findIndex(project => `#${project.slug}` === window.location.hash);
      if (index < 0) return;
      if (matchMedia('(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches && !lenis) return;
      requestAnimationFrame(() => requestAnimationFrame(() => { if (trigger) goTo(index, 0); else document.getElementById(projects[index].slug)?.scrollIntoView({ block: 'start' }); }));
    };
    void document.fonts.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', loadHash, { once: true });
    loadHash();
    return () => {
      window.removeEventListener('load', loadHash);
      document.removeEventListener('click', onClick);
      root.removeEventListener('focusin', onFocus);
      root.querySelectorAll('img').forEach(image => image.removeEventListener('load', refreshAfterImageLoad));
      window.clearTimeout(hashTimer);
      media.revert();
    };
  }, [lenis]);

  return (
    <section ref={section} id="projects" className="projects-section" aria-label="Projects">
      <div ref={track} className="projects-track">
        {projects.map((project, index) => (
          <article key={project.slug} id={project.slug} className="project-panel" data-project-panel aria-labelledby={`${project.slug}-title`}>
            <div className="project-card-backdrop" aria-hidden="true" />
            <ProjectThumb project={project} index={index} />
            <div className="project-panel-copy">
              <header className="project-panel-top label">
                <span>{String(index + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</span>
                <a href={project.repo} target="_blank" rel="noopener noreferrer">{project.repo.replace('https://github.com/', '').replace(/\/$/, '')} ↗</a>
              </header>
              <h2 id={`${project.slug}-title`} className="display project-panel-title">
                {project.title.split(/(\s+)/).filter(Boolean).map((word, wordIndex) => word.trim() ? <span className="project-title-mask" key={`${word}-${wordIndex}`}><span className="project-title-word-inner">{word}</span></span> : ' ')}
              </h2>
              <div className="project-panel-content">
                <div className="project-copy-body">
                  <p className="project-summary">{project.summary}</p>
                  {project.details?.length ? <div className="project-details">{project.details.map(detail => <p key={detail}>{detail}</p>)}</div> : null}
                  {project.highlights?.length ? <ul className="project-details project-highlights">{project.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul> : null}
                </div>
                <div className="project-meta">
                  <ul className="label tags" aria-label={`${project.title} technology stack`}>{project.stack.map(tag => <li key={tag}>{tag}</li>)}</ul>
                  <nav className="project-links label" aria-label={`${project.title} links`}>
                    {project.links.map(link => <a className="text-link" key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}
                  </nav>
                </div>
              </div>
            </div>
            {index === 0 && <div className="project-card-edge" aria-hidden="true" />}
          </article>
        ))}
      </div>
      <div className="projects-controls">
        <div className="project-progress" aria-label="Project progress">
          <div className="project-progress-line"><span ref={progress} /></div>
          <nav className="project-markers label" aria-label="Project sections">
            {projects.map((project, index) => <a key={project.slug} href={`#${project.slug}`} data-project-marker aria-label={`Go to ${project.title}`} aria-current={index === 0 ? 'step' : undefined}>{String(index + 1).padStart(2, '0')}</a>)}
          </nav>
        </div>
        <a href="#checkpoints" className="label skip-projects">Skip projects ↓</a>
      </div>
    </section>
  );
}
