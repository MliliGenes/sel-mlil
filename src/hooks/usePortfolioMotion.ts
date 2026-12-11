import { useLayoutEffect, type RefObject } from 'react';
import { gsap, ScrollTrigger, SplitText, motion } from '../lib/motion';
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
        const scrambleGlyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const scrambleTweens = new Map<HTMLAnchorElement, gsap.core.Tween>();
        const scrambleLinks = Array.from(element.querySelectorAll<HTMLAnchorElement>('[data-scramble]'));
        let focusFrame = 0;
        const runScramble = (link: HTMLAnchorElement) => {
          const visual = link.querySelector<HTMLElement>('[aria-hidden="true"]');
          const label = link.dataset.scramble ?? visual?.textContent ?? '';
          if (!visual || !label || scrambleTweens.has(link)) return;
          const state = { progress: 0 };
          const tween = gsap.to(state, {
            progress: 1,
            duration: 0.6,
            ease: 'none',
            onUpdate: () => {
              const settled = Math.floor(state.progress * label.length);
              visual.textContent = Array.from(label, (character, index) => {
                if (character === ' ' || index < settled) return character;
                return scrambleGlyphs[Math.floor(Math.random() * scrambleGlyphs.length)] ?? character;
              }).join('');
            },
            onComplete: () => {
              visual.textContent = label;
              scrambleTweens.delete(link);
            },
          });
          scrambleTweens.set(link, tween);
        };
        const onScramble = (event: Event) => {
          const link = event.currentTarget;
          if (link instanceof HTMLAnchorElement) runScramble(link);
        };
        const onTab = (event: KeyboardEvent) => {
          if (event.key !== 'Tab') return;
          cancelAnimationFrame(focusFrame);
          focusFrame = requestAnimationFrame(() => {
            const focused = document.activeElement;
            const link = focused instanceof HTMLAnchorElement ? focused.closest<HTMLAnchorElement>('[data-scramble]') : null;
            if (link && element.contains(link)) runScramble(link);
          });
        };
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
        scrambleLinks.forEach(link => {
          link.addEventListener('pointerenter', onScramble);
          link.addEventListener('focus', onScramble);
          link.addEventListener('focusin', onScramble);
        });
        element.addEventListener('keydown', onTab);

        const lettersByLine = localSplits.map((split, index) => ({
          line: lines[index],
          chars: split.chars as HTMLElement[],
          points: [] as { x: number; y: number }[],
          moveX: [] as gsap.QuickToFunc[],
          moveY: [] as gsap.QuickToFunc[],
          driftPercent: index === 0 ? -12 : 12,
          measuredTop: 0,
          baseLeft: 0,
          width: 1,
        }));
        let radius = 160;
        let hasMeasurements = false;
        let pointerFrame = 0;
        let pointerX = 0;
        let pointerY = 0;
        let pointerType = '';
        let pointerInside = false;
        let measuredScrollY = 0;
        let heroStart = 0;
        let heroHeight = 1;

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
        const reset = () => lettersByLine.forEach(group => {
          group.moveX.forEach(move => move(0));
          group.moveY.forEach(move => move(0));
        });
        const scrollProgress = () => Math.max(0, Math.min(1, (window.scrollY - heroStart) / heroHeight));
        const applyPointer = () => {
          pointerFrame = 0;
          if (!hasMeasurements) return;
          if (pointerType !== 'mouse' || !pointerInside) {
            reset();
            return;
          }
          const progress = scrollProgress();
          lettersByLine.forEach(group => {
            const left = group.baseLeft + group.driftPercent / 100 * progress * group.width;
            const top = group.measuredTop - (window.scrollY - measuredScrollY);
            group.points.forEach((point, index) => {
              const dx = pointerX - (left + point.x);
              const dy = pointerY - (top + point.y);
              const distance = Math.hypot(dx, dy);
              const linear = Math.max(0, 1 - distance / radius);
              const influence = linear * linear * (3 - 2 * linear);
              const amount = distance === 0 ? 0 : influence / distance;
              group.moveX[index](dx * amount * 24);
              group.moveY[index](dy * amount * 12);
            });
          });
        };
        const schedulePointer = () => {
          if (!pointerFrame) pointerFrame = requestAnimationFrame(applyPointer);
        };
        const measure = () => {
          radius = Math.max(160, Math.min(320, window.innerWidth * 0.2));
          const heroRect = hero.getBoundingClientRect();
          measuredScrollY = window.scrollY;
          heroStart = measuredScrollY + heroRect.top;
          heroHeight = Math.max(1, heroRect.height);
          const progress = scrollProgress();
          lettersByLine.forEach(group => {
            group.moveX.forEach(move => move.tween.kill());
            group.moveY.forEach(move => move.tween.kill());
            gsap.set(group.chars, { clearProps: 'transform' });
            const lineRect = group.line.getBoundingClientRect();
            group.measuredTop = lineRect.top;
            group.width = Math.max(1, lineRect.width);
            group.baseLeft = lineRect.left - group.driftPercent / 100 * progress * group.width;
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
          if (pointerInside) schedulePointer();
        };
        const move = (event: PointerEvent) => {
          pointerX = event.clientX;
          pointerY = event.clientY;
          pointerType = event.pointerType;
          pointerInside = true;
          schedulePointer();
        };
        const leave = () => { pointerInside = false; schedulePointer(); };
        const onBlur = leave;
        const resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(hero);
        const onRefresh = () => measure();
        ScrollTrigger.addEventListener('refresh', onRefresh);
        window.addEventListener('resize', onRefresh);
        measure();
        hero.addEventListener('pointermove', move);
        hero.addEventListener('pointerleave', leave);
        hero.addEventListener('pointercancel', leave);
        window.addEventListener('blur', onBlur);

        return () => {
          scrambleLinks.forEach(link => {
            link.removeEventListener('pointerenter', onScramble);
            link.removeEventListener('focus', onScramble);
            link.removeEventListener('focusin', onScramble);
            const tween = scrambleTweens.get(link);
            tween?.kill();
            const visual = link.querySelector<HTMLElement>('[aria-hidden="true"]');
            if (visual) visual.textContent = link.dataset.scramble ?? visual.textContent;
          });
          scrambleTweens.clear();
          cancelAnimationFrame(focusFrame);
          element.removeEventListener('keydown', onTab);
          cancelAnimationFrame(pointerFrame);
          ScrollTrigger.removeEventListener('refresh', onRefresh);
          window.removeEventListener('resize', onRefresh);
          resizeObserver.disconnect();
          hero.removeEventListener('pointermove', move);
          hero.removeEventListener('pointerleave', leave);
          hero.removeEventListener('pointercancel', leave);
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
