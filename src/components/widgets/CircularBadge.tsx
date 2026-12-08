import { lazy, Suspense, type MouseEvent, type ReactNode } from 'react';
import { useLenis } from '../../lib/lenis-context';

const CircularText = lazy(() => import('./CircularText'));

type CircularBadgeProps = {
  text: string;
  direction?: 'clockwise' | 'counterclockwise';
  label: string;
  target: 'about' | 'top';
  className?: string;
  children: ReactNode;
  sideReveal?: { trigger: string; start: string; end: string; scale: string; ease?: string; hideUntilEnter?: boolean };
};

export default function CircularBadge({ text, direction = 'clockwise', label, target, className = '', children, sideReveal }: CircularBadgeProps) {
  const lenis = useLenis();
  const href = target === 'about' ? '#about' : '#top';

  const scroll = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!lenis) return;
    event.preventDefault();
    window.history.replaceState(null, '', href);
    if (target === 'about') lenis.scrollTo('#about', { duration: 0.8, easing: value => 1 - Math.pow(2, -10 * value) });
    else lenis.scrollTo(0, { duration: 0.8, easing: value => 1 - Math.pow(2, -10 * value) });
  };

  return <a className={`circular-badge label ${className}`} href={href} aria-label={label} onClick={scroll}
    data-side-reveal={sideReveal ? 'none' : undefined}
    data-side-x={sideReveal ? '0' : undefined}
    data-side-scale={sideReveal?.scale}
    data-side-opacity="1"
    data-side-hide-until-enter={sideReveal?.hideUntilEnter ? '' : undefined}
    data-side-ease={sideReveal?.ease}
    data-side-trigger={sideReveal?.trigger}
    data-side-start={sideReveal?.start}
    data-side-end={sideReveal?.end}>
    <span className="circular-badge-art" aria-hidden="true">
      <Suspense fallback={null}>
        <CircularText text={text} repeat={2} size={130} fontSize={11} fontWeight={400} spinDuration={14} direction={direction} onHover="speedUp" ring draggable={false} hoverTilt={0}>
          {children}
        </CircularText>
      </Suspense>
    </span>
  </a>;
}
