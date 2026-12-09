import { useLayoutEffect, type RefObject } from 'react';
import { gsap, SplitText, motion } from '../lib/motion';
import { scheduleScrollTriggerRefresh } from '../lib/scroll-trigger-refresh';

export function usePortfolioMotion(root: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const element = root.current;
    if (!element) return;
    let active = true;
    let splits: SplitText[] = [];
    let pointerMedia: gsap.MatchMedia | undefined;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('.hero-line', element).forEach((line, index) => {
          // Scroll drift starts at zero and stays on the parent line.
          gsap.fromTo(line, { xPercent: 0 }, {
            xPercent: index === 0 ? -12 : 12,
            ease: 'none',
            scrollTrigger: { trigger: '.hero', start: 0, end: 'bottom top', scrub: true, invalidateOnRefresh: true },
          });
        });
      });
      media.add('(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo('.statement-word', { opacity: 0.6 }, {
          opacity: 1,
          stagger: motion.stagger,
          ease: 'none',
          scrollTrigger: { trigger: '.statement', start: 'top 80%', end: 'bottom 55%', scrub: true },
        });
      });
    }, element);

    void document.fonts.ready.then(() => {
      if (!active) return;
      pointerMedia = gsap.matchMedia();
      pointerMedia.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const hero = element.querySelector<HTMLElement>('.hero');
        const visualLines = gsap.utils.toArray<HTMLElement>('.hero-reveal', element);
        const localSplits = visualLines.map(line => SplitText.create(line, {
          type: 'chars',
          charsClass: 'hero-char',
          tag: 'span',
          aria: 'none',
        }));
        splits = localSplits;
        const lines = gsap.utils.toArray<HTMLElement>('.hero-line', element);
        if (!hero || localSplits.length === 0 || lines.length !== localSplits.length) {
          localSplits.forEach(split => split.revert());
          splits = [];
          return;
        }

        const lettersByLine = localSplits.map((split, index) => ({
          line: lines[index],
          chars: split.chars as HTMLElement[],
          points: [] as { x: number; y: number }[],
          moveX: [] as gsap.QuickToFunc[],
          moveY: [] as gsap.QuickToFunc[],
        }));
        let radius = 160;
        let hasMeasurements = false;

        const createSetters = (group: typeof lettersByLine[number]) => {
          group.moveX = group.chars.map(char => gsap.quickTo(char, 'x', {
            duration: motion.hoverDuration,
            ease: motion.revealEase,
          }));
          group.moveY = group.chars.map(char => gsap.quickTo(char, 'y', {
            duration: motion.hoverDuration,
            ease: motion.revealEase,
          }));
        };
        const measure = () => {
          radius = Math.max(160, Math.min(320, window.innerWidth * 0.2));
          lettersByLine.forEach(group => {
            group.moveX.forEach(move => move.tween.kill());
            group.moveY.forEach(move => move.tween.kill());
            gsap.set(group.chars, { clearProps: 'transform' });
            const lineRect = group.line.getBoundingClientRect();
            group.points = group.chars.map(char => {
              const rect = char.getBoundingClientRect();
              return {
                x: rect.left + rect.width / 2 - lineRect.left,
                y: rect.top + rect.height / 2 - lineRect.top,
              };
            });
            createSetters(group);
          });
          hasMeasurements = true;
        };
        const reset = () => lettersByLine.forEach(group => {
          group.moveX.forEach(move => move(0));
          group.moveY.forEach(move => move(0));
        });
        const move = (event: PointerEvent) => {
          if (event.pointerType !== 'mouse' || !hasMeasurements) {
            reset();
            return;
          }
          lettersByLine.forEach(group => {
            // Parent bounds carry current scroll drift; cached letter centers
            // keep pointer events from measuring animated characters.
            const rect = group.line.getBoundingClientRect();
            group.points.forEach((point, index) => {
              const dx = event.clientX - (rect.left + point.x);
              const dy = event.clientY - (rect.top + point.y);
              const distance = Math.hypot(dx, dy);
              const linear = Math.max(0, 1 - distance / radius);
              const influence = linear * linear * (3 - 2 * linear);
              const amount = distance === 0 ? 0 : influence / distance;
              group.moveX[index](dx * amount * 24);
              group.moveY[index](dy * amount * 12);
            });
          });
        };
        const onBlur = () => reset();
        const resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(hero);
        measure();
        hero.addEventListener('pointermove', move);
        hero.addEventListener('pointerleave', reset);
        hero.addEventListener('pointercancel', reset);
        window.addEventListener('blur', onBlur);

        return () => {
          resizeObserver.disconnect();
          hero.removeEventListener('pointermove', move);
          hero.removeEventListener('pointerleave', reset);
          hero.removeEventListener('pointercancel', reset);
          window.removeEventListener('blur', onBlur);
          lettersByLine.forEach(group => {
            group.moveX.forEach(set => set.tween.kill());
            group.moveY.forEach(set => set.tween.kill());
            gsap.set(group.chars, { clearProps: 'transform' });
          });
          localSplits.forEach(split => split.revert());
          if (splits === localSplits) splits = [];
        };
      }, element);
      scheduleScrollTriggerRefresh();
    });

    return () => {
      active = false;
      pointerMedia?.revert();
      context.revert();
      splits.forEach(split => split.revert());
    };
  }, [enabled, root]);
}
