import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { profile } from '../data/profile';
import { gsap, ScrollTrigger } from '../lib/motion';

export default function Marquee() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const context = gsap.context(() => {
      gsap.matchMedia().add('(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const rows = Array.from(element.querySelectorAll<HTMLElement>('.marquee-row'));
        const groups = rows.map(row => row.querySelector<HTMLElement>('.marquee-group')!);
        const widths = groups.map(group => group.getBoundingClientRect().width);
        const positions = [0, 0];
        const setters = rows.map(row => gsap.quickSetter(row, 'x', 'px'));
        rows.forEach((row, index) => gsap.set(row, { x: index === 0 ? 0 : -widths[index] }));
        let speed = 36;
        let targetSpeed = 36;
        let visible = false;
        const resize = new ResizeObserver(() => groups.forEach((group, index) => {
          widths[index] = group.getBoundingClientRect().width;
          positions[index] %= Math.max(widths[index], 1);
          setters[index](index === 0 ? -positions[index] : positions[index] - widths[index]);
        }));
        groups.forEach(group => resize.observe(group));
        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
        observer.observe(element);
        const trigger = ScrollTrigger.create({
          onUpdate: self => { targetSpeed = Math.min(360, 36 + Math.abs(self.getVelocity()) * 0.08); },
        });
        const tick = (_time: number, deltaTime: number) => {
          if (pausedRef.current || !visible || document.hidden || widths.some(width => width === 0)) return;
          const dt = Math.min(deltaTime / 1000, 0.05);
          const decay = 1 - Math.exp(-dt / 0.35);
          targetSpeed += (36 - targetSpeed) * decay;
          speed += (targetSpeed - speed) * decay;
          positions.forEach((position, index) => {
            const width = widths[index];
            positions[index] = (position + speed * dt) % width;
            setters[index](index === 0 ? -positions[index] : positions[index] - width);
          });
        };
        gsap.ticker.add(tick);
        return () => { gsap.ticker.remove(tick); trigger.kill(); observer.disconnect(); resize.disconnect(); };
      });
    }, element);
    return () => context.revert();
  }, []);

  return (
    <div ref={root} className="marquee" role="region" aria-label={profile.keywords.join(', ')}>
      <div className="marquee-track" aria-hidden="true">
        {[
          { direction: 'forward', words: profile.keywords },
          { direction: 'reverse', words: [...profile.keywords].reverse() },
        ].map(({ direction, words }) => (
          <div className="marquee-row" data-direction={direction} key={direction}>
            {[0, 1].map(copy => <div className="marquee-group display" key={copy}>{words.map((word, index) => <span key={`${word}-${index}`}>{word}<span className="marquee-separator"> / </span></span>)}</div>)}
          </div>
        ))}
      </div>
      <div className="section-pad marquee-controls"><button className="label text-link" type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? 'Resume marquee' : 'Pause marquee'}</button></div>
    </div>
  );
}
