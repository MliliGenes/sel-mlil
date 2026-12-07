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
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        const track = element.querySelector<HTMLElement>('.marquee-track')!;
        const group = element.querySelector<HTMLElement>('.marquee-group')!;
        gsap.set(track, { x: 0 });
        let width = group.getBoundingClientRect().width;
        let position = 0;
        let speed = 36;
        let targetSpeed = 36;
        let visible = false;
        const setX = gsap.quickSetter(track, 'x', 'px');
        const resize = new ResizeObserver(() => { width = group.getBoundingClientRect().width; });
        resize.observe(group);
        const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
        observer.observe(element);
        const trigger = ScrollTrigger.create({
          onUpdate: self => { targetSpeed = Math.min(360, 36 + Math.abs(self.getVelocity()) * 0.08); },
        });
        const tick = (_time: number, deltaTime: number) => {
          if (pausedRef.current || !visible || document.hidden || width === 0) return;
          const dt = Math.min(deltaTime / 1000, 0.05);
          const decay = 1 - Math.exp(-dt / 0.35);
          targetSpeed += (36 - targetSpeed) * decay;
          speed += (targetSpeed - speed) * decay;
          position = (position + speed * dt) % width;
          setX(-position);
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
        {[0, 1].map(copy => <div className="marquee-group display" key={copy}>{profile.keywords.map(word => <span key={word}>{word}<span className="marquee-separator"> / </span></span>)}</div>)}
      </div>
      <div className="section-pad marquee-controls"><button className="label text-link" type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? 'Resume marquee' : 'Pause marquee'}</button></div>
    </div>
  );
}
