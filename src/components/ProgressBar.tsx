import { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, motion } from '../lib/motion';

export default function ProgressBar() {
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const context = gsap.context(() => {
      gsap.matchMedia().add({ reduced: '(prefers-reduced-motion: reduce)', full: '(prefers-reduced-motion: no-preference)' }, ({ conditions }) => {
        if (conditions?.reduced) {
          // Direct position feedback, without tweening or smoothing.
          const update = () => {
            const distance = document.documentElement.scrollHeight - window.innerHeight;
            gsap.set(bar.current, { scaleX: distance > 0 ? window.scrollY / distance : 1 });
          };
          const trigger = ScrollTrigger.create({ onUpdate: update, onRefresh: update });
          update();
          return () => trigger.kill();
        }
        gsap.fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: motion.progressScrub } });
      });
    });
    return () => context.revert();
  }, []);
  return <div className="progress-bar" ref={bar} aria-hidden="true" />;
}
