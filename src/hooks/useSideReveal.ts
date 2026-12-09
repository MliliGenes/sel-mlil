import { useLayoutEffect, type RefObject } from 'react';
import { gsap, ScrollTrigger } from '../lib/motion';

const desktopMotion = '(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function token(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function xOffset(side: string) {
  if (side === 'none') return 0;
  const value = token('--enter-x', '10vw');
  const amount = Number.parseFloat(value) || 0;
  const pixels = value.endsWith('vw') ? window.innerWidth * amount / 100 : amount;
  return side === 'right' ? pixels : -pixels;
}

function scaleValue(name: string, fallback: number) {
  return Number.parseFloat(token(name, String(fallback))) || fallback;
}

export function useSideReveal(root: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const element = root.current;
    if (!element) return;
    const media = gsap.matchMedia();
    media.add(desktopMotion, () => {
      const triggers: ScrollTrigger[] = [];
      const animatedTargets: HTMLElement[] = [];
      const focusCleanups: Array<() => void> = [];
      const revealRoots = gsap.utils.toArray<HTMLElement>('[data-side-reveal]', element);
      revealRoots.forEach(revealRoot => {
        const side = revealRoot.dataset.sideReveal ?? 'left';
        const targetSelector = revealRoot.dataset.sideTargets;
        const targets = targetSelector
          ? Array.from(revealRoot.querySelectorAll<HTMLElement>(targetSelector))
          : [revealRoot];
        if (targets.length === 0) return;

        const triggerSelector = revealRoot.dataset.sideTrigger;
        const trigger = triggerSelector ? element.querySelector<HTMLElement>(triggerSelector) ?? revealRoot : revealRoot;
        const origin = side === 'right' ? 'right center' : 'left center';
        const enterScale = Number.parseFloat(revealRoot.dataset.sideScale ?? '') || scaleValue('--enter-scale', 0.88);
        const enterOpacity = revealRoot.dataset.sideOpacity === undefined
          ? scaleValue('--enter-opacity', 0)
          : Number.parseFloat(revealRoot.dataset.sideOpacity);
        const enterX = () => revealRoot.dataset.sideX !== undefined ? Number.parseFloat(revealRoot.dataset.sideX) || 0 : xOffset(side);
        const enterY = Number.parseFloat(revealRoot.dataset.sideY ?? '') || 0;
        const start = () => revealRoot.dataset.sideStart ?? 'top 90%';
        const end = () => revealRoot.dataset.sideEnd ?? 'top 45%';
        const stagger = Number.parseFloat(revealRoot.dataset.sideStagger ?? token('--side-stagger', '0.08')) || 0;
        const ease = revealRoot.dataset.sideEase ?? 'power2.out';
        animatedTargets.push(...targets);
        const hideUntilEnter = revealRoot.hasAttribute('data-side-hide-until-enter');
        const setEnterState = () => gsap.set(targets, { x: enterX(), y: enterY, scale: enterScale, opacity: enterOpacity, transformOrigin: origin });
        if (hideUntilEnter) setEnterState();
        const enter = gsap.fromTo(targets, {
          x: enterX,
          y: () => enterY,
          scale: () => enterScale,
          opacity: () => enterOpacity,
          transformOrigin: origin,
        }, {
          x: () => 0,
          y: () => 0,
          scale: () => 1,
          opacity: () => 1,
          stagger,
          ease,
          immediateRender: false,
          scrollTrigger: {
            trigger,
            start,
            end,
            scrub: 1,
            invalidateOnRefresh: true,
            onRefresh: self => {
              if (hideUntilEnter && self.progress === 0) setEnterState();
            },
            onEnter: () => gsap.set(targets, { willChange: 'transform, opacity' }),
            onEnterBack: () => gsap.set(targets, { willChange: 'transform, opacity' }),
            onLeave: () => gsap.set(targets, { clearProps: 'willChange' }),
            onLeaveBack: () => gsap.set(targets, { clearProps: 'willChange' }),
          },
        });
        if (enter.scrollTrigger) triggers.push(enter.scrollTrigger);
        if (revealRoot.hasAttribute('data-side-hide-until-enter')) {
          const revealForFocus = () => enter.progress(1);
          revealRoot.addEventListener('focusin', revealForFocus);
          focusCleanups.push(() => revealRoot.removeEventListener('focusin', revealForFocus));
        }

        const marker = revealRoot.querySelector<HTMLElement>('[data-side-marker]');
        if (marker) {
          animatedTargets.push(marker);
          const markerTween = gsap.fromTo(marker, { scale: 0 }, {
            scale: 1,
            transformOrigin: 'center center',
            ease: 'power2.out',
            immediateRender: false,
            scrollTrigger: {
              trigger: revealRoot,
              start: () => 'top 85%',
              end: () => 'top 45%',
              scrub: 1,
              invalidateOnRefresh: true,
            },
          });
          if (markerTween.scrollTrigger) triggers.push(markerTween.scrollTrigger);
        }

        if (revealRoot.hasAttribute('data-side-exit') && revealRoot.offsetHeight <= window.innerHeight * 0.6) {
          const exitScale = scaleValue('--exit-scale', 0.94);
          const exitOpacity = scaleValue('--exit-opacity', 0.5);
          animatedTargets.push(revealRoot);
          const exit = gsap.fromTo(revealRoot, { scale: 1, opacity: 1 }, {
            scale: () => exitScale,
            opacity: () => exitOpacity,
            transformOrigin: origin,
            ease: 'power2.in',
            immediateRender: false,
            scrollTrigger: {
              trigger: revealRoot,
              start: () => 'bottom 35%',
              end: () => 'bottom top',
              scrub: 1,
              invalidateOnRefresh: true,
              onEnter: () => gsap.set(revealRoot, { willChange: 'transform, opacity' }),
              onEnterBack: () => gsap.set(revealRoot, { willChange: 'transform, opacity' }),
              onLeave: () => gsap.set(revealRoot, { clearProps: 'willChange' }),
              onLeaveBack: () => gsap.set(revealRoot, { clearProps: 'willChange' }),
            },
          });
          if (exit.scrollTrigger) triggers.push(exit.scrollTrigger);
        }
      });

      return () => {
        focusCleanups.forEach(cleanup => cleanup());
        triggers.forEach(item => item.kill());
        gsap.set(animatedTargets, { clearProps: 'willChange' });
      };
    }, element);
    return () => media.revert();
  }, [enabled, root]);
}
