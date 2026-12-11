import type Lenis from 'lenis';

type AnchorClickEvent = {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  preventDefault: () => void;
};

const easeOut = (value: number) => 1 - Math.pow(2, -10 * value);

export function isPlainPrimaryClick(event: AnchorClickEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function focusAnchorTarget(target: HTMLElement) {
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

export function scrollToLocalAnchor(event: AnchorClickEvent, lenis: Lenis | null, id: string) {
  if (!isPlainPrimaryClick(event) || !lenis) return false;
  const target = document.getElementById(id);
  if (!target) return false;

  event.preventDefault();
  window.history.replaceState(null, '', `#${id}`);
  lenis.scrollTo(target, {
    duration: 0.8,
    easing: easeOut,
    force: true,
    onComplete: () => focusAnchorTarget(target),
  });
  return true;
}
