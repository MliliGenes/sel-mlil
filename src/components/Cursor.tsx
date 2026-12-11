import { useLayoutEffect, useRef } from 'react';
import { gsap, motion } from '../lib/motion';

export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const context = gsap.context(() => {
      gsap.matchMedia().add({ fine: '(pointer: fine) and (hover: hover) and (forced-colors: none)', reduced: '(prefers-reduced-motion: reduce)' }, ({ conditions }) => {
        if (!conditions?.fine || conditions.reduced) return;
        const dot = element.querySelector<HTMLElement>('.cursor-dot')!;
        const ring = element.querySelector<HTMLElement>('.cursor-ring')!;
        const shape = element.querySelector<HTMLElement>('.cursor-ring-shape')!;
        const reduced = conditions.reduced;
        const ringX = reduced ? null : gsap.quickTo(ring, 'x', { duration: motion.cursorLag, ease: motion.revealEase });
        const ringY = reduced ? null : gsap.quickTo(ring, 'y', { duration: motion.cursorLag, ease: motion.revealEase });
        const scaleX = reduced ? null : gsap.quickTo(shape, 'scaleX', { duration: motion.hoverDuration, ease: motion.revealEase });
        const scaleY = reduced ? null : gsap.quickTo(shape, 'scaleY', { duration: motion.hoverDuration, ease: motion.revealEase });
        let active = false;
        let interactive = false;
        const hide = () => {
          active = false;
          element.classList.remove('is-active');
          document.documentElement.classList.remove('custom-cursor-active');
          document.documentElement.classList.remove('cx');
        };
        const hover = (event: PointerEvent) => {
          const next = event.target instanceof Element && !!event.target.closest('a, button, .project-panel, .project-thumb');
          if (next === interactive) return;
          interactive = next;
          element.classList.toggle('is-interactive', interactive);
          scaleX?.(interactive ? 2.2 : 1);
          scaleY?.(interactive ? 2.2 : 1);
        };
        const move = (event: PointerEvent) => {
          if (event.pointerType === 'touch') { hide(); return; }
          const { clientX: x, clientY: y } = event;
          gsap.set(dot, { x, y });
          if (!active || reduced) {
            ringX?.tween.pause(); ringY?.tween.pause();
            gsap.set(ring, { x, y });
          } else { ringX?.(x); ringY?.(y); }
          active = true;
          hover(event);
          element.classList.add('is-active');
          document.documentElement.classList.add('custom-cursor-active');
          document.documentElement.classList.add('cx');
        };
        const leave = (event: PointerEvent) => { if (!event.relatedTarget) hide(); };
        const keydown = (event: KeyboardEvent) => { if (event.key === 'Tab') hide(); };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerover', hover);
        window.addEventListener('pointerout', leave);
        window.addEventListener('blur', hide);
        window.addEventListener('keydown', keydown);
        document.addEventListener('visibilitychange', hide);
        return () => {
          hide(); element.classList.remove('is-interactive');
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerover', hover);
          window.removeEventListener('pointerout', leave);
          window.removeEventListener('blur', hide);
          window.removeEventListener('keydown', keydown);
          document.removeEventListener('visibilitychange', hide);
          ringX?.tween.kill(); ringY?.tween.kill(); scaleX?.tween.kill(); scaleY?.tween.kill();
        };
      });
    }, element);
    return () => context.revert();
  }, []);

  return <div className="cursor" ref={root} aria-hidden="true"><div className="cursor-dot" /><div className="cursor-ring"><div className="cursor-ring-shape" /></div></div>;
}
