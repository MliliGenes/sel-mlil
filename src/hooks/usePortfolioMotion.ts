import { useLayoutEffect, type RefObject } from 'react';
import { gsap, ScrollTrigger, motion } from '../lib/motion';

export function usePortfolioMotion(root: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    let active = true;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero-reveal', { yPercent: 110, duration: motion.revealDuration, stagger: motion.stagger, ease: motion.heroEase });
        gsap.utils.toArray<HTMLElement>('.hero-line', element).forEach((line, index) => {
          gsap.to(line, { xPercent: index === 0 ? -12 : 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        });
        gsap.fromTo('.statement-word', { opacity: 0.15 }, { opacity: 1, stagger: motion.stagger, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 80%', end: 'bottom 55%', scrub: true } });
        const cleanups = gsap.utils.toArray<HTMLElement>('[data-reveal]', element).map(row => {
          const reveal = gsap.from(row, { y: 60, opacity: 0, duration: motion.revealDuration, ease: motion.revealEase, scrollTrigger: { trigger: row, start: 'top 88%', once: true } });
          const showOnFocus = () => { reveal.progress(1); };
          row.addEventListener('focusin', showOnFocus);
          return () => row.removeEventListener('focusin', showOnFocus);
        });
        return () => cleanups.forEach(cleanup => cleanup());
      });
      media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const cleanups = gsap.utils.toArray<HTMLElement>('.project-row', element).map(row => {
          const tween = gsap.to(row.querySelector('.row-title'), { x: 24, duration: motion.hoverDuration, ease: motion.revealEase, paused: true });
          const enter = () => { tween.play(); };
          const leave = () => { tween.reverse(); };
          row.addEventListener('mouseenter', enter);
          row.addEventListener('mouseleave', leave);
          return () => { row.removeEventListener('mouseenter', enter); row.removeEventListener('mouseleave', leave); };
        });
        return () => cleanups.forEach(cleanup => cleanup());
      });
    }, element);
    void document.fonts.ready.then(() => { if (active) ScrollTrigger.refresh(); });
    return () => { active = false; context.revert(); };
  }, [root]);
}
